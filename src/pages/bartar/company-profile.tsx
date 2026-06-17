import { useState, useEffect } from "react";
import { useGetMe, useUpdateMe, useSubmitKyc, useGetKycStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Building2, FileText, Upload, Save } from "lucide-react";

const COMPANY_TYPES = ["COOPERATIVE", "EXPORTER", "IMPORTER", "PROCESSOR", "TRADER", "LOGISTICS", "AGRI_TECH"] as const;

interface CompanyProfile {
  companyName: string;
  companyType: string;
  cacNumber: string;
  state: string;
  address: string;
  annualTradeVolume: string;
  cacCertUrl: string;
  nepcLicenseUrl: string;
}

export default function CompanyProfile() {
  const { toast } = useToast();
  const { data: user, isLoading: userLoading } = useGetMe();
  const { data: kycDoc, isLoading: kycLoading } = useGetKycStatus();
  const updateMeMutation = useUpdateMe();
  const submitKycMutation = useSubmitKyc();

  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile>({
    companyName: "",
    companyType: "",
    cacNumber: "",
    state: "",
    address: "",
    annualTradeVolume: "",
    cacCertUrl: "",
    nepcLicenseUrl: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        companyName: user.businessName ?? "",
        companyType: user.role ?? "",
        state: user.state ?? "",
      }));
    }
  }, [user]);

  useEffect(() => {
    if (kycDoc) {
      setProfile((prev) => ({
        ...prev,
        cacNumber: kycDoc.cacNumber ?? "",
        cacCertUrl: kycDoc.businessDocUrl ?? "",
        nepcLicenseUrl: kycDoc.exportLicenseUrl ?? "",
      }));
    }
  }, [kycDoc]);

  const kycStatus = kycDoc?.status ?? "PENDING_SUBMISSION";
  const canEditKyc = kycStatus === "REJECTED" || kycStatus === "PENDING_SUBMISSION";

  const update = <K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMeMutation.mutateAsync({
        data: {
          businessName: profile.companyName || undefined,
          state: profile.state || undefined,
        },
      });

      if (canEditKyc && profile.cacNumber) {
        try {
          await submitKycMutation.mutateAsync({
            data: {
              cacNumber: profile.cacNumber,
              businessDocUrl: profile.cacCertUrl || undefined,
              exportLicenseUrl: profile.nepcLicenseUrl || undefined,
            },
          });
        } catch (kycErr: any) {
          if (kycErr?.status !== 409) throw kycErr;
        }
      }

      toast({ title: "Profile updated", description: "Company profile saved successfully." });
      setIsEditing(false);
    } catch (err: any) {
      toast({ title: "Error", description: err?.data?.error ?? err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (userLoading || kycLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Company Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your enterprise information and documents</p>
        </div>
        {!isEditing && (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            <Building2 className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-secondary" />
            Registered Details
          </CardTitle>
          <CardDescription>Your registration and KYC information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!isEditing ? (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
              <div>
                <dt className="text-muted-foreground">Company Name</dt>
                <dd className="font-medium mt-1 text-foreground">{profile.companyName || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Company Type</dt>
                <dd className="font-medium mt-1 text-foreground">{profile.companyType || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">CAC Registration No.</dt>
                <dd className="font-medium mt-1 text-foreground font-mono">{profile.cacNumber || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">State</dt>
                <dd className="font-medium mt-1 text-foreground">{profile.state || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Address</dt>
                <dd className="font-medium mt-1 text-foreground">{profile.address || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Annual Trade Volume (USD)</dt>
                <dd className="font-medium mt-1 text-foreground">
                  {profile.annualTradeVolume ? `$${Number(profile.annualTradeVolume).toLocaleString()}` : "—"}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input value={profile.companyName} onChange={(e) => update("companyName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Company Type</Label>
                  <Select value={profile.companyType} onValueChange={(v) => update("companyType", v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPANY_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>CAC Registration Number</Label>
                  <Input value={profile.cacNumber} onChange={(e) => update("cacNumber", e.target.value)}
                    disabled={!canEditKyc} />
                  {!canEditKyc && (
                    <p className="text-xs text-muted-foreground">KYC already {kycStatus.toLowerCase().replace(/_/g, " ")} — contact support to update.</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={profile.state} onChange={(e) => update("state", e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Textarea value={profile.address} onChange={(e) => update("address", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Annual Trade Volume (USD)</Label>
                <Input type="number" min="0" value={profile.annualTradeVolume}
                  onChange={(e) => update("annualTradeVolume", e.target.value)} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-secondary" />
            Document Uploads
          </CardTitle>
          <CardDescription>Upload regulatory documents for verification</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium text-sm">CAC Certificate</p>
              <p className="text-xs text-muted-foreground mt-0.5">{profile.cacCertUrl ? "Uploaded" : "Not uploaded"}</p>
            </div>
            <Button variant="outline" size="sm" disabled={!isEditing}>
              <Upload className="h-4 w-4 mr-2" />
              {profile.cacCertUrl ? "Replace" : "Upload"}
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium text-sm">NEPC Export License</p>
              <p className="text-xs text-muted-foreground mt-0.5">{profile.nepcLicenseUrl ? "Uploaded" : "Not uploaded"}</p>
            </div>
            <Button variant="outline" size="sm" disabled={!isEditing}>
              <Upload className="h-4 w-4 mr-2" />
              {profile.nepcLicenseUrl ? "Replace" : "Upload"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isEditing && (
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      )}
    </div>
  );
}
