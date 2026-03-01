import { supabase, getSupabaseConfig } from './supabase.js';
import { logError, logInfo } from './observability.js';

function toNum(v, fallback = null) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}



async function withObs(op, fn) {
  try {
    const out = await fn();
    logInfo(`api_${op}_ok`);
    return out;
  } catch (e) {
    logError(`api_${op}_error`, e);
    throw e;
  }
}

function mapProviderPresence(row) {
  return {
    id: row.provider_id,
    name: row.display_name || 'Provider',
    status: row.is_available ? 'Active' : 'Busy',
    zone: 'Live',
    pos: { lat: row.lat, lng: row.lng },
    rating: row.rating,
    updatedAt: row.updated_at,
  };
}

export const api = {
  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async signIn(email, password) {
    return withObs('signin', async () => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    });
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getDashboardCounts() {
    return withObs('dashboard_counts', async () => {
    const [{ count: providersCount, error: e1 }, { count: jobsCount, error: e2 }, { count: customersCount, error: e3 }, { count: alertsCount, error: e4 }] = await Promise.all([
      supabase.from('provider_presence').select('provider_id', { head: true, count: 'exact' }).eq('is_available', true),
      supabase.from('service_requests').select('id', { head: true, count: 'exact' }).in('status', ['pending', 'assigned', 'en_route', 'arrived', 'in_progress']),
      supabase.from('profiles').select('id', { head: true, count: 'exact' }),
      supabase.from('notifications').select('id', { head: true, count: 'exact' }).is('read_at', null),
    ]);

    if (e1 || e2 || e3 || e4) {
      const msg = e1?.message || e2?.message || e3?.message || e4?.message;
      throw new Error(msg || 'Unable to load dashboard counts.');
    }

    return {
      providers: providersCount || 0,
      jobsLive: jobsCount || 0,
      customers: customersCount || 0,
      alerts: alertsCount || 0,
    };
    });
  },

  async listProviderPresence() {
    return withObs('list_provider_presence', async () => {
    const { data, error } = await supabase
      .from('provider_presence')
      .select('provider_id, display_name, lat, lng, rating, is_available, updated_at')
      .eq('is_available', true)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(mapProviderPresence);
    });
  },

  subscribeProviderPresence(onChange) {
    return supabase
      .channel(`provider_presence_live_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'provider_presence' },
        () => onChange()
      )
      .subscribe();
  },

  unsubscribe(channel) {
    if (!channel) return;
    supabase.removeChannel(channel);
  },

  async createServiceRequest(payload) {
    return withObs('create_service_request', async () => {
    const session = await this.getSession();
    if (!session?.user?.id) throw new Error('No active session.');

    const row = {
      user_id: session.user.id,
      status: 'pending',
      service_type: payload.serviceType || null,
      breakdown_details: payload.breakdownDetails || null,
      pickup_lat: toNum(payload.pickupLat),
      pickup_lng: toNum(payload.pickupLng),
      destination_lat: toNum(payload.destinationLat),
      destination_lng: toNum(payload.destinationLng),
    };

    const { data, error } = await supabase
      .from('service_requests')
      .insert(row)
      .select('id, status, created_at')
      .single();

    if (error) throw error;
    return data;
    });
  },

  async listServiceRequests(limit = 50) {
    const { data, error } = await supabase
      .from('service_requests')
      .select('id, status, service_type, breakdown_details, pickup_lat, pickup_lng, destination_lat, destination_lng, created_at, updated_at, assigned_provider_id')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  async updateServiceRequestStatus(requestId, status) {
    const { data, error } = await supabase
      .from('service_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', requestId)
      .select('id, status, assigned_provider_id, updated_at')
      .single();

    if (error) throw error;
    return data;
  },

  statusTransition(currentStatus, action) {
    const s = String(currentStatus || 'pending').toLowerCase();
    if (action === 'cancel') {
      if (['completed', 'cancelled'].includes(s)) return null;
      return 'cancelled';
    }
    const map = {
      pending: 'assigned',
      assigned: 'en_route',
      en_route: 'arrived',
      arrived: 'in_progress',
      in_progress: 'completed',
    };
    return map[s] || null;
  },

  subscribeServiceRequests(onChange) {
    return supabase
      .channel(`service_requests_live_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests' },
        () => onChange()
      )
      .subscribe();
  },

  async upsertMyProfile(payload) {
    const session = await this.getSession();
    if (!session?.user?.id) throw new Error('No active session.');

    const row = {
      id: session.user.id,
      full_name: payload.fullName || null,
      phone: payload.phone || null,
    };

    const { error } = await supabase.from('profiles').upsert(row, { onConflict: 'id' });
    if (error) throw error;
  },


  async createManagedAccount(payload) {
    return withObs('create_managed_account', async () => {
      const cfg = getSupabaseConfig();
      if (!cfg.adminApiUrl) {
        throw new Error('ADMIN_API_URL is not configured.');
      }

      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData?.session?.access_token;
      if (!accessToken) {
        throw new Error('No active session token. Please sign in again.');
      }

      const base = cfg.adminApiUrl.replace(/\/$/, '');
      const endpoint = base.includes('/functions/v1/admin-accounts')
        ? base
        : `${base}/admin/accounts`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Provisioning failed (${res.status}).`);
      }

      return res.json();
    });
  },

  async listMyNotifications(limit = 20) {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, title, body, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  async listOnboardingQueue({ status = '', accountType = '', q = '' } = {}) {
    return withObs('list_onboarding_queue', async () => {
      const cfg = getSupabaseConfig();
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData?.session?.access_token;
      if (!accessToken) throw new Error('No active session token.');

      const base = `${cfg.url.replace(/\/$/, '')}/functions/v1/onboarding-crud/onboarding`;
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (accountType) params.set('accountType', accountType);
      if (q) params.set('q', q);

      const endpoint = params.toString() ? `${base}?${params.toString()}` : base;
      const res = await fetch(endpoint, {
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message || body?.error || `Queue failed (${res.status})`);
      }
      return body.items || [];
    });
  },

  async getOnboardingDetail(onboardingId) {
    return withObs('get_onboarding_detail', async () => {
      const cfg = getSupabaseConfig();
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData?.session?.access_token;
      if (!accessToken) throw new Error('No active session token.');

      const endpoint = `${cfg.url.replace(/\/$/, '')}/functions/v1/onboarding-crud/onboarding/${onboardingId}`;
      const res = await fetch(endpoint, {
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message || body?.error || `Detail failed (${res.status})`);
      }
      return body;
    });
  },

  async onboardingAction(onboardingId, action, payload = null) {
    return withObs(`onboarding_action_${action}`, async () => {
      const cfg = getSupabaseConfig();
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData?.session?.access_token;
      if (!accessToken) throw new Error('No active session token.');

      const endpoint = `${cfg.url.replace(/\/$/, '')}/functions/v1/onboarding-crud/onboarding/${onboardingId}/${action}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: payload ? JSON.stringify(payload) : null,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message || body?.error || `Action failed (${res.status})`);
      }
      return body;
    });
  },

  async onboardingCreateResource(onboardingId, resource, payload) {
    return withObs(`onboarding_create_${resource}`, async () => {
      const cfg = getSupabaseConfig();
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData?.session?.access_token;
      if (!accessToken) throw new Error('No active session token.');

      const endpoint = `${cfg.url.replace(/\/$/, '')}/functions/v1/onboarding-crud/onboarding/${onboardingId}/${resource}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload || {}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message || body?.error || `Create resource failed (${res.status})`);
      }
      return body;
    });
  },

  async onboardingSubmit(onboardingId) {
    return this.onboardingAction(onboardingId, 'submit');
  },

};
