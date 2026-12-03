import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { emitAppEvent } from "@/lib/events";

export type BranchType = "retail_shop" | "warehouse_godown" | "wholesale_depot";

export interface BranchItem {
  id: number;
  tenant_id: number;
  name: string;
  code: string;
  type: BranchType;
  phone: string;
  email?: string | null;
  city: string;
  address?: string | null;
  fbr_pos_id?: string | null;
  fbr_enabled?: boolean;
  fbr_mode?: string;
  di_enabled?: boolean;
  di_mode?: string;
  branch_ntn?: string | null;
  is_main: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BranchFBRSettings {
  branch_id: number;
  branch_name: string;
  branch_code: string;
  tenant_ntn?: string | null;
  tenant_strn?: string | null;
  fbr_enabled: boolean;
  fbr_mode: "mock" | "sandbox" | "live";
  fbr_pos_id?: string | null;
  fbr_sandbox_pos_id?: string | null;
  has_fbr_sandbox_token: boolean;
  fbr_sandbox_token_masked?: string | null;
  has_fbr_live_token: boolean;
  fbr_live_token_masked?: string | null;
  di_enabled: boolean;
  di_mode: "sandbox" | "live";
  di_sandbox_pos_id?: string | null;
  di_live_pos_id?: string | null;
  has_di_sandbox_token: boolean;
  di_sandbox_token_masked?: string | null;
  has_di_live_token: boolean;
  di_live_token_masked?: string | null;
  branch_ntn?: string | null;
  branch_strn?: string | null;
  branch_province?: string | null;
  di_scenario_id?: string | null;
  business_activities?: string[];
  business_sector?: string | null;
  applicable_scenarios?: string[];
  fbr_atl_status?: string | null;
  fbr_reg_type?: string | null;
  fbr_verified_at?: string | null;
}

export interface BranchFBRSettingsUpdatePayload {
  fbr_enabled?: boolean;
  fbr_mode?: "mock" | "sandbox" | "live";
  fbr_pos_id?: string | null;
  fbr_sandbox_pos_id?: string | null;
  fbr_sandbox_token?: string;
  fbr_live_token?: string;
  clear_fbr_sandbox_token?: boolean;
  clear_fbr_live_token?: boolean;
  di_enabled?: boolean;
  di_mode?: "sandbox" | "live";
  di_sandbox_pos_id?: string | null;
  di_live_pos_id?: string | null;
  di_sandbox_token?: string;
  di_live_token?: string;
  clear_di_sandbox_token?: boolean;
  clear_di_live_token?: boolean;
  branch_ntn?: string | null;
  branch_strn?: string | null;
  branch_province?: string | null;
  di_scenario_id?: string | null;
  business_activities?: string[];
  business_sector?: string | null;
}

export interface BranchFBRTestResult {
  success: boolean;
  channel: string;
  mode: string;
  status: string;
  code: number;
  fbr_invoice_number?: string | null;
  message: string;
}

export interface FBRReferenceData {
  provinces: string[];
  uoms: string[];
  scenarios: { id: string; label: string; sale_type?: string }[];
  hs_codes: { hs_code: string; description: string }[];
  business_activities?: string[];
  business_sectors?: string[];
  sale_types?: { id: number; description: string }[];
  source: string;
}

export interface FBRVerifyCompanyResult {
  verified: boolean;
  reg_no: string;
  atl_status: string;
  registration_type: string;
  message: string;
}

export interface FBRAutoSandboxResult {
  total_tested: number;
  passed_count: number;
  failed_count: number;
  results: {
    scenario_id: string;
    description: string;
    success: boolean;
    status: string;
    fbr_invoice_number?: string | null;
    message: string;
  }[];
}

export interface BranchQuotaUsage {
  used: number;
  max: number;
  is_unlimited: boolean;
  is_reached: boolean;
  plan_name: string;
  plan_slug: string;
}

export interface BranchListResponse {
  branches: BranchItem[];
  quota: BranchQuotaUsage;
  total: number;
}

export interface BranchCreatePayload {
  name: string;
  code: string;
  type?: BranchType;
  phone: string;
  email?: string | null;
  city: string;
  address?: string | null;
  fbr_pos_id?: string | null;
  is_main?: boolean;
  is_active?: boolean;
}

export interface BranchUpdatePayload {
  name?: string;
  code?: string;
  type?: BranchType;
  phone?: string;
  email?: string | null;
  city?: string;
  address?: string | null;
  fbr_pos_id?: string | null;
  is_active?: boolean;
  is_main?: boolean;
}

export const branchService = {
  /**
   * List all branches / shops / godowns for the authenticated business.
   */
  async listBranches(params?: {
    search?: string;
    city?: string;
    branch_type?: BranchType;
    is_active?: boolean;
  }): Promise<BranchListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append("search", params.search);
    if (params?.city) searchParams.append("city", params.city);
    if (params?.branch_type) searchParams.append("branch_type", params.branch_type);
    if (params?.is_active !== undefined) searchParams.append("is_active", String(params.is_active));

    const qs = searchParams.toString();
    const url = qs ? `${API_ENDPOINTS.TENANT.BRANCHES}?${qs}` : API_ENDPOINTS.TENANT.BRANCHES;

    return apiClient<BranchListResponse>(url, {
      method: "GET",
    });
  },

  /**
   * Get specific branch details by ID.
   */
  async getBranch(branchId: number): Promise<BranchItem> {
    return apiClient<BranchItem>(API_ENDPOINTS.TENANT.BRANCH_DETAIL(branchId), {
      method: "GET",
    });
  },

  /**
   * Create a new shop or warehouse location (enforces plan quota).
   */
  async createBranch(payload: BranchCreatePayload): Promise<BranchItem> {
    const res = await apiClient<BranchItem>(API_ENDPOINTS.TENANT.BRANCHES, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    emitAppEvent("branches:changed", "created", res);
    return res;
  },

  /**
   * Update an existing branch.
   */
  async updateBranch(branchId: number, payload: BranchUpdatePayload): Promise<BranchItem> {
    const res = await apiClient<BranchItem>(API_ENDPOINTS.TENANT.BRANCH_DETAIL(branchId), {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    emitAppEvent("branches:changed", "updated", res);
    return res;
  },

  /**
   * Mark this branch as the primary headquarters.
   */
  async setMainBranch(branchId: number): Promise<BranchItem> {
    const res = await apiClient<BranchItem>(API_ENDPOINTS.TENANT.BRANCH_SET_MAIN(branchId), {
      method: "POST",
    });
    emitAppEvent("branches:changed", "updated", res);
    return res;
  },

  /**
   * Permanently delete a branch.
   */
  async deleteBranch(branchId: number): Promise<{ message: string }> {
    const res = await apiClient<{ message: string }>(API_ENDPOINTS.TENANT.BRANCH_DETAIL(branchId), {
      method: "DELETE",
    });
    emitAppEvent("branches:changed", "deleted", { id: branchId });
    return res;
  },

  async getFbrSettings(branchId: number): Promise<BranchFBRSettings> {
    return apiClient<BranchFBRSettings>(API_ENDPOINTS.TENANT.BRANCH_FBR_SETTINGS(branchId), {
      method: "GET",
    });
  },

  async updateFbrSettings(
    branchId: number,
    payload: BranchFBRSettingsUpdatePayload
  ): Promise<BranchFBRSettings> {
    const res = await apiClient<BranchFBRSettings>(API_ENDPOINTS.TENANT.BRANCH_FBR_SETTINGS(branchId), {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    emitAppEvent("branches:changed", "updated", { id: branchId });
    return res;
  },

  async testFbrConnection(
    branchId: number,
    channel: "pos_ims" | "digital_invoicing"
  ): Promise<BranchFBRTestResult> {
    return apiClient<BranchFBRTestResult>(API_ENDPOINTS.TENANT.BRANCH_FBR_TEST(branchId), {
      method: "POST",
      body: JSON.stringify({ channel }),
    });
  },

  async getFbrReferenceData(params?: {
    branchId?: number;
    reloadLive?: boolean;
  }): Promise<FBRReferenceData> {
    const sp = new URLSearchParams();
    if (params?.branchId) sp.append("branch_id", String(params.branchId));
    if (params?.reloadLive) sp.append("reload_live", "true");
    const qs = sp.toString();
    const url = qs ? `${API_ENDPOINTS.TENANT.FBR_REFERENCE_DATA}?${qs}` : API_ENDPOINTS.TENANT.FBR_REFERENCE_DATA;
    return apiClient<FBRReferenceData>(url, { method: "GET" });
  },

  async getFbrHsCodeUoms(
    hsCode: string,
    branchId?: number
  ): Promise<{ hs_code: string; uoms: string[]; source: string }> {
    const sp = new URLSearchParams();
    sp.append("hs_code", hsCode);
    if (branchId) sp.append("branch_id", String(branchId));
    return apiClient<{ hs_code: string; uoms: string[]; source: string }>(
      `${API_ENDPOINTS.TENANT.FBR_HS_UOMS}?${sp.toString()}`,
      { method: "GET" }
    );
  },

  async verifyCompanyFbr(branchId: number): Promise<FBRVerifyCompanyResult> {
    return apiClient<FBRVerifyCompanyResult>(API_ENDPOINTS.TENANT.BRANCH_FBR_VERIFY_COMPANY(branchId), {
      method: "POST",
    });
  },

  async runAutoSandbox(branchId: number): Promise<FBRAutoSandboxResult> {
    return apiClient<FBRAutoSandboxResult>(API_ENDPOINTS.TENANT.BRANCH_FBR_RUN_SANDBOX(branchId), {
      method: "POST",
    });
  },

  async getFbrTransTypes(branchId?: number): Promise<{ items: { id: number; description: string }[]; source: string }> {
    const qs = branchId ? `?branch_id=${branchId}` : "";
    return apiClient(`${API_ENDPOINTS.TENANT.FBR_TRANS_TYPES}${qs}`, { method: "GET" });
  },

  async getFbrRates(params: {
    transTypeId: number;
    province?: string;
    branchId?: number;
  }): Promise<{ items: { rate_id: number; rate_desc: string; rate_value?: number }[]; source: string }> {
    const sp = new URLSearchParams({ trans_type_id: String(params.transTypeId) });
    if (params.province) sp.append("province", params.province);
    if (params.branchId) sp.append("branch_id", String(params.branchId));
    return apiClient(`${API_ENDPOINTS.TENANT.FBR_RATES}?${sp.toString()}`, { method: "GET" });
  },

  async getFbrSroSchedules(params: {
    rateId: number;
    province?: string;
    branchId?: number;
  }): Promise<{ items: { sro_id: number; sro_desc: string }[]; source: string }> {
    const sp = new URLSearchParams({ rate_id: String(params.rateId) });
    if (params.province) sp.append("province", params.province);
    if (params.branchId) sp.append("branch_id", String(params.branchId));
    return apiClient(`${API_ENDPOINTS.TENANT.FBR_SRO_SCHEDULES}?${sp.toString()}`, { method: "GET" });
  },

  async getFbrSroItems(params: {
    sroId: number;
    branchId?: number;
  }): Promise<{ items: { sro_item_id: number | string; sro_item_desc: string }[]; source: string }> {
    const sp = new URLSearchParams({ sro_id: String(params.sroId) });
    if (params.branchId) sp.append("branch_id", String(params.branchId));
    return apiClient(`${API_ENDPOINTS.TENANT.FBR_SRO_ITEMS}?${sp.toString()}`, { method: "GET" });
  },
};
