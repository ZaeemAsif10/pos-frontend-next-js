"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  IconCheck,
  IconFileInvoice,
  IconLoader2,
  IconPlayerPlay,
  IconPlugConnected,
  IconReceipt2,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  branchService,
  type BranchFBRSettings,
  type BranchFBRTestResult,
  type BranchItem,
  type FBRAutoSandboxResult,
  type FBRReferenceData,
  type FBRVerifyCompanyResult,
} from "@/services/branch.service";

interface BranchFbrSettingsDialogProps {
  branch: BranchItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

const DEFAULT_ACTIVITIES = [
  "Manufacturer",
  "Importer",
  "Distributor",
  "Wholesaler",
  "Retailer",
  "Exporter",
  "Service Provider",
  "Other",
];

const DEFAULT_SECTORS = [
  "FMCG",
  "Wholesale / Retails",
  "Pharmaceuticals",
  "Textile",
  "Steel",
  "Services",
  "Mobile",
  "Petroleum",
  "Automobile",
  "Cement or Concrete Blocks",
  "CNG Stations",
  "Electricity Distribution",
  "Gas Distribution",
  "Potassium Chlorate",
  "Telecom",
  "All Other Sectors",
];

export function BranchFbrSettingsDialog({
  branch,
  open,
  onOpenChange,
  onSaved,
}: BranchFbrSettingsDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [testingChannel, setTestingChannel] = React.useState<"pos_ims" | "digital_invoicing" | null>(null);
  const [verifyingCompany, setVerifyingCompany] = React.useState(false);
  const [runningSandbox, setRunningSandbox] = React.useState(false);
  const [testResult, setTestResult] = React.useState<BranchFBRTestResult | null>(null);
  const [verifyResult, setVerifyResult] = React.useState<FBRVerifyCompanyResult | null>(null);
  const [sandboxReport, setSandboxReport] = React.useState<FBRAutoSandboxResult | null>(null);
  const [settings, setSettings] = React.useState<BranchFBRSettings | null>(null);
  const [refData, setRefData] = React.useState<FBRReferenceData | null>(null);

  // POS IMS form state
  const [fbrEnabled, setFbrEnabled] = React.useState(false);
  const [fbrMode, setFbrMode] = React.useState<"mock" | "sandbox" | "live">("mock");
  const [fbrSandboxPosId, setFbrSandboxPosId] = React.useState("");
  const [fbrLivePosId, setFbrLivePosId] = React.useState("");
  const [fbrSandboxToken, setFbrSandboxToken] = React.useState("");
  const [fbrLiveToken, setFbrLiveToken] = React.useState("");

  // Digital Invoicing form state
  const [diEnabled, setDiEnabled] = React.useState(false);
  const [diMode, setDiMode] = React.useState<"sandbox" | "live">("sandbox");
  const [diSandboxPosId, setDiSandboxPosId] = React.useState("");
  const [diLivePosId, setDiLivePosId] = React.useState("");
  const [diSandboxToken, setDiSandboxToken] = React.useState("");
  const [diLiveToken, setDiLiveToken] = React.useState("");
  const [branchNtn, setBranchNtn] = React.useState("");
  const [branchStrn, setBranchStrn] = React.useState("");
  const [branchProvince, setBranchProvince] = React.useState("Punjab");
  const [diScenarioId, setDiScenarioId] = React.useState("SN001");
  const [businessActivities, setBusinessActivities] = React.useState<string[]>(["Wholesaler", "Retailer"]);
  const [businessSector, setBusinessSector] = React.useState<string>("Wholesale / Retails");

  React.useEffect(() => {
    if (!open || !branch) return;
    let cancelled = false;
    setTestResult(null);
    setVerifyResult(null);
    setSandboxReport(null);
    setLoading(true);

    Promise.all([
      branchService.getFbrSettings(branch.id),
      branchService.getFbrReferenceData().catch(() => null),
    ])
      .then(([data, ref]) => {
        if (cancelled) return;
        setSettings(data);
        if (ref) setRefData(ref);

        setFbrEnabled(data.fbr_enabled);
        setFbrMode(data.fbr_mode || "mock");
        setFbrSandboxPosId(data.fbr_sandbox_pos_id || "");
        setFbrLivePosId(data.fbr_pos_id || "");
        setFbrSandboxToken("");
        setFbrLiveToken("");

        setDiEnabled(data.di_enabled);
        setDiMode(data.di_mode || "sandbox");
        setDiSandboxPosId(data.di_sandbox_pos_id || "");
        setDiLivePosId(data.di_live_pos_id || "");
        setDiSandboxToken("");
        setDiLiveToken("");
        setBranchNtn(data.branch_ntn || "");
        setBranchStrn(data.branch_strn || "");
        setBranchProvince(data.branch_province || "Punjab");
        setDiScenarioId(data.di_scenario_id || "SN001");
        setBusinessActivities(data.business_activities?.length ? data.business_activities : ["Wholesaler", "Retailer"]);
        setBusinessSector(data.business_sector || "Wholesale / Retails");
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err?.message || "Failed to load branch FBR settings");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, branch]);

  const persistSettings = async () => {
    if (!branch) return null;
    const updated = await branchService.updateFbrSettings(branch.id, {
      fbr_enabled: fbrEnabled,
      fbr_mode: fbrMode,
      fbr_sandbox_pos_id: fbrSandboxPosId.trim() || null,
      fbr_pos_id: fbrLivePosId.trim() || null,
      ...(fbrSandboxToken.trim() ? { fbr_sandbox_token: fbrSandboxToken.trim() } : {}),
      ...(fbrLiveToken.trim() ? { fbr_live_token: fbrLiveToken.trim() } : {}),
      di_enabled: diEnabled,
      di_mode: diMode,
      di_sandbox_pos_id: diSandboxPosId.trim() || null,
      di_live_pos_id: diLivePosId.trim() || null,
      ...(diSandboxToken.trim() ? { di_sandbox_token: diSandboxToken.trim() } : {}),
      ...(diLiveToken.trim() ? { di_live_token: diLiveToken.trim() } : {}),
      branch_ntn: branchNtn.trim() || null,
      branch_strn: branchStrn.trim() || null,
      branch_province: branchProvince,
      di_scenario_id: diScenarioId,
      business_activities: businessActivities,
      business_sector: businessSector,
    });
    setSettings(updated);
    setFbrSandboxToken("");
    setFbrLiveToken("");
    setDiSandboxToken("");
    setDiLiveToken("");
    onSaved?.();
    return updated;
  };

  const handleSave = async () => {
    if (!branch) return;
    setSaving(true);
    try {
      await persistSettings();
      toast.success(`FBR & Digital Invoice settings saved for ${branch.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save FBR settings";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (channel: "pos_ims" | "digital_invoicing") => {
    if (!branch) return;
    setTestingChannel(channel);
    setTestResult(null);
    try {
      await persistSettings();
      const res = await branchService.testFbrConnection(branch.id, channel);
      setTestResult(res);
      if (res.success) {
        toast.success("FBR connection verified", { description: res.message });
      } else {
        toast.warning("FBR test returned an issue", { description: res.message });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to test FBR connection";
      toast.error(msg);
    } finally {
      setTestingChannel(null);
    }
  };

  const handleVerifyCompany = async () => {
    if (!branch) return;
    setVerifyingCompany(true);
    setVerifyResult(null);
    try {
      await persistSettings();
      const res = await branchService.verifyCompanyFbr(branch.id);
      setVerifyResult(res);
      if (res.verified) {
        toast.success("Company verified with FBR", { description: res.message });
      } else {
        toast.warning("FBR verification returned an issue", { description: res.message });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to verify company with FBR");
    } finally {
      setVerifyingCompany(false);
    }
  };

  const handleRunAutoSandbox = async () => {
    if (!branch) return;
    setRunningSandbox(true);
    setSandboxReport(null);
    try {
      await persistSettings();
      const report = await branchService.runAutoSandbox(branch.id);
      setSandboxReport(report);
      if (report.passed_count > 0 && report.failed_count === 0) {
        toast.success(`All ${report.passed_count} Sandbox scenarios passed!`);
      } else {
        toast.warning(
          `Sandbox finished: ${report.passed_count} passed, ${report.failed_count} failed`
        );
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to run auto sandbox testing");
    } finally {
      setRunningSandbox(false);
    }
  };

  const toggleActivity = (act: string) => {
    setBusinessActivities((prev) =>
      prev.includes(act)
        ? prev.length > 1
          ? prev.filter((a) => a !== act)
          : prev
        : [...prev, act]
    );
  };

  const activitiesList = refData?.business_activities?.length ? refData.business_activities : DEFAULT_ACTIVITIES;
  const sectorsList = refData?.business_sectors?.length ? refData.business_sectors : DEFAULT_SECTORS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconShieldCheck className="h-5 w-5 text-primary" />
            <span>
              Business Location FBR Settings {branch ? `— ${branch.name}` : ""}
            </span>
          </DialogTitle>
          <DialogDescription>
            Configure per-branch FBR Tier-1 POS (IMS) and FBR Digital Invoicing (PRAL v1.12) credentials, business sector, and sandbox verification.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
            <IconLoader2 className="h-4 w-4 animate-spin" />
            Loading FBR configuration...
          </div>
        ) : (
          <Tabs defaultValue="pos" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="pos" className="gap-1.5 text-xs">
                <IconReceipt2 className="h-3.5 w-3.5" />
                FBR Settings (POS)
                {fbrEnabled && (
                  <Badge variant="outline" className="ml-1 text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-600">
                    ON
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="di" className="gap-1.5 text-xs">
                <IconFileInvoice className="h-3.5 w-3.5" />
                Digital Invoice Settings
                {diEnabled && (
                  <Badge variant="outline" className="ml-1 text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-600">
                    ON
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: FBR POS (IMS) */}
            <TabsContent value="pos" className="space-y-4 pt-3">
              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                <div>
                  <Label htmlFor="fbr-pos-enable" className="text-xs font-semibold cursor-pointer">
                    Enable FBR POS Integration for this location
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically fiscalize retail POS counter receipts via FBR IMS
                  </p>
                </div>
                <Switch
                  id="fbr-pos-enable"
                  checked={fbrEnabled}
                  onCheckedChange={setFbrEnabled}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">FBR Integration Mode</Label>
                  <Select value={fbrMode} onValueChange={(v) => setFbrMode(v as "mock" | "sandbox" | "live")}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mock">Mock Mode (Local Simulation)</SelectItem>
                      <SelectItem value="sandbox">FBR Sandbox (Testing)</SelectItem>
                      <SelectItem value="live">FBR Live (Production)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {fbrMode === "live" ? "Live POSID" : "Sandbox POSID"}
                  </Label>
                  {fbrMode === "live" ? (
                    <Input
                      placeholder="e.g. 818744"
                      value={fbrLivePosId}
                      onChange={(e) => setFbrLivePosId(e.target.value)}
                      className="font-mono text-xs"
                    />
                  ) : (
                    <Input
                      placeholder="e.g. 818744"
                      value={fbrSandboxPosId}
                      onChange={(e) => setFbrSandboxPosId(e.target.value)}
                      className="font-mono text-xs"
                    />
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">
                      {fbrMode === "live" ? "Live POS Bearer Token" : "Sandbox POS Bearer Token"}
                    </Label>
                    {(fbrMode === "live" ? settings?.has_fbr_live_token : settings?.has_fbr_sandbox_token) && (
                      <span className="text-[11px] font-mono text-emerald-600">
                        Saved: {fbrMode === "live" ? settings?.fbr_live_token_masked : settings?.fbr_sandbox_token_masked}
                      </span>
                    )}
                  </div>
                  <Input
                    type="password"
                    name="fbr_pos_bearer_token"
                    autoComplete="new-password"
                    placeholder={
                      (fbrMode === "live" ? settings?.has_fbr_live_token : settings?.has_fbr_sandbox_token)
                        ? "Leave blank to keep existing saved token, or paste new token"
                        : "Paste FBR POS Bearer Token (e.g. 1298b5eb-...)"
                    }
                    value={fbrMode === "live" ? fbrLiveToken : fbrSandboxToken}
                    onChange={(e) =>
                      fbrMode === "live"
                        ? setFbrLiveToken(e.target.value)
                        : setFbrSandboxToken(e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={testingChannel !== null}
                  onClick={() => handleTest("pos_ims")}
                  className="gap-1.5 text-xs"
                >
                  {testingChannel === "pos_ims" ? (
                    <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <IconPlugConnected className="h-3.5 w-3.5" />
                  )}
                  Save &amp; Test FBR POS
                </Button>
              </div>
            </TabsContent>

            {/* TAB 2: DIGITAL INVOICING (PRAL DI v1.12) */}
            <TabsContent value="di" className="space-y-4 pt-3">
              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                <div>
                  <Label htmlFor="fbr-di-enable" className="text-xs font-semibold cursor-pointer">
                    Enable Digital Invoice Integration for this location
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Submit B2B/wholesale invoices &amp; Digital Invoice products to FBR PRAL API
                  </p>
                </div>
                <Switch
                  id="fbr-di-enable"
                  checked={diEnabled}
                  onCheckedChange={setDiEnabled}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Digital Invoice Integration Mode</Label>
                  <Select value={diMode} onValueChange={(v) => setDiMode(v as "sandbox" | "live")}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandbox">Digital Invoice Sandbox</SelectItem>
                      <SelectItem value="live">Digital Invoice Live</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {diMode === "live" ? "Digital Invoice Live POSID" : "Digital Invoice Sandbox POSID (Optional)"}
                  </Label>
                  <Input
                    placeholder="Optional POSID"
                    value={diMode === "live" ? diLivePosId : diSandboxPosId}
                    onChange={(e) =>
                      diMode === "live"
                        ? setDiLivePosId(e.target.value)
                        : setDiSandboxPosId(e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Branch NTN / CNIC</Label>
                  <Input
                    name="fbr_branch_ntn"
                    autoComplete="off"
                    placeholder={settings?.tenant_ntn ? `Fallback: ${settings.tenant_ntn}` : "e.g. 1234567"}
                    value={branchNtn}
                    onChange={(e) => setBranchNtn(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Branch STRN (Optional)</Label>
                  <Input
                    name="fbr_branch_strn"
                    autoComplete="off"
                    placeholder={settings?.tenant_strn ? `Fallback: ${settings.tenant_strn}` : "e.g. 17-00-1234-567-89"}
                    value={branchStrn}
                    onChange={(e) => setBranchStrn(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Seller Province</Label>
                  <Select value={branchProvince} onValueChange={setBranchProvince}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(refData?.provinces || ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory"]).map(
                        (p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Default Sandbox Scenario ID</Label>
                  <Select value={diScenarioId} onValueChange={setDiScenarioId}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {(refData?.scenarios || [{ id: "SN001", label: "SN001 — Standard Rate (Registered)" }]).map(
                        (sc) => (
                          <SelectItem key={sc.id} value={sc.id}>
                            {sc.label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">
                      {diMode === "live" ? "Digital Invoice Live Token" : "Digital Invoice Sandbox Token"}
                    </Label>
                    {(diMode === "live" ? settings?.has_di_live_token : settings?.has_di_sandbox_token) && (
                      <span className="text-[11px] font-mono text-emerald-600">
                        Saved: {diMode === "live" ? settings?.di_live_token_masked : settings?.di_sandbox_token_masked}
                      </span>
                    )}
                  </div>
                  <Input
                    type="password"
                    name="fbr_pos_bearer_token"
                    autoComplete="new-password"
                    placeholder={
                      (diMode === "live" ? settings?.has_di_live_token : settings?.has_di_sandbox_token)
                        ? "Leave blank to keep existing saved token, or paste new token"
                        : "Paste FBR Digital Invoice Bearer Token (e.g. 87bf243b-...)"
                    }
                    value={diMode === "live" ? diLiveToken : diSandboxToken}
                    onChange={(e) =>
                      diMode === "live"
                        ? setDiLiveToken(e.target.value)
                        : setDiSandboxToken(e.target.value)
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              {/* FBR Business Nature & Sector */}
              <div className="rounded-xl border p-3.5 space-y-3 bg-muted/15">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">FBR Business Nature &amp; Sector</div>
                    <p className="text-[11px] text-muted-foreground">
                      Determines applicable FBR Sandbox Certification scenarios (Section 10)
                    </p>
                  </div>
                  {settings?.applicable_scenarios && (
                    <Badge variant="outline" className="text-[10.5px] font-mono">
                      {settings.applicable_scenarios.length} Scenarios Auto-Mapped
                    </Badge>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">
                    Business Activity (Select all applicable)
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {activitiesList.map((act) => {
                      const active = businessActivities.includes(act);
                      return (
                        <button
                          key={act}
                          type="button"
                          onClick={() => toggleActivity(act)}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                            active
                              ? "border-[#2CA01C] bg-[#2CA01C] text-white"
                              : "border-border bg-background text-foreground hover:bg-muted"
                          )}
                        >
                          {act}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">
                    Business Sector (Select one)
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {sectorsList.map((sec) => {
                      const active = businessSector === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setBusinessSector(sec)}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                            active
                              ? "border-[#2CA01C] bg-[#2CA01C]/15 text-[#1F7A14] font-semibold"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {sec}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {settings?.applicable_scenarios && settings.applicable_scenarios.length > 0 && (
                  <div className="pt-1 flex flex-wrap items-center gap-1 text-[10.5px]">
                    <span className="text-muted-foreground font-medium mr-1">Mapped Scenarios:</span>
                    {settings.applicable_scenarios.map((sc) => (
                      <span
                        key={sc}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                      >
                        {sc}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* FBR Verification & Automated Sandbox Certification */}
              <div className="rounded-xl border p-3.5 space-y-3 bg-muted/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">
                      FBR Verification &amp; Automated Sandbox Certification
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Verify taxpayer status via FBR STATL/Get_Reg_Type or run applicable sandbox scenarios
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {settings?.fbr_atl_status && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          settings.fbr_atl_status.toLowerCase() === "active"
                            ? "border-emerald-500/30 text-emerald-600"
                            : "border-amber-500/30 text-amber-600"
                        )}
                      >
                        ATL: {settings.fbr_atl_status}
                      </Badge>
                    )}
                    {settings?.fbr_reg_type && (
                      <Badge variant="outline" className="text-[10px]">
                        {settings.fbr_reg_type}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={verifyingCompany}
                      onClick={handleVerifyCompany}
                      className="gap-1.5 text-xs"
                    >
                      {verifyingCompany ? (
                        <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <IconShieldCheck className="h-3.5 w-3.5" />
                      )}
                      Verify Company with FBR
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={runningSandbox}
                      onClick={handleRunAutoSandbox}
                      className="gap-1.5 text-xs"
                    >
                      {runningSandbox ? (
                        <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <IconPlayerPlay className="h-3.5 w-3.5" />
                      )}
                      Run Auto Sandbox Testing
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={testingChannel !== null}
                    onClick={() => handleTest("digital_invoicing")}
                    className="gap-1.5 text-xs"
                  >
                    {testingChannel === "digital_invoicing" ? (
                      <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <IconPlugConnected className="h-3.5 w-3.5" />
                    )}
                    Save &amp; Test Digital Invoice
                  </Button>
                </div>

                {verifyResult && (
                  <div
                    className={cn(
                      "rounded-lg border p-2.5 text-xs",
                      verifyResult.verified
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    <div className="font-semibold">
                      {verifyResult.verified ? "FBR Company Verified" : "FBR Verification Status"}
                    </div>
                    <div>{verifyResult.message}</div>
                  </div>
                )}

                {sandboxReport && (
                  <div className="rounded-lg border bg-background p-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>Auto Sandbox Results</span>
                      <span className="font-mono text-[11px]">
                        {sandboxReport.passed_count}/{sandboxReport.total_tested} Passed
                      </span>
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-border/60">
                      {sandboxReport.results.map((r) => (
                        <div key={r.scenario_id} className="py-1.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-bold mr-1.5">{r.scenario_id}</span>
                            <span className="text-muted-foreground text-[11px]">{r.message}</span>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "shrink-0 text-[10px]",
                              r.success
                                ? "border-emerald-500/30 text-emerald-600"
                                : "border-rose-500/30 text-rose-600"
                            )}
                          >
                            {r.success ? "PASS" : "FAIL"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}

        {testResult && (
          <div
            className={`rounded-lg border p-3 text-xs flex items-start gap-2 ${
              testResult.success
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            }`}
          >
            {testResult.success ? (
              <IconCheck className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <IconX className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-semibold">
                {testResult.channel.toUpperCase()} ({testResult.mode}) — {testResult.status.toUpperCase()}
              </div>
              <div>{testResult.message}</div>
              {testResult.fbr_invoice_number && (
                <div className="font-mono text-[11px]">FBR Ref: {testResult.fbr_invoice_number}</div>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" disabled={saving || loading} onClick={handleSave}>
            {saving && <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />}
            Update FBR Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
