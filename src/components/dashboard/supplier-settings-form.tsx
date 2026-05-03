"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle } from "lucide-react";
import { updateSupplierSettings } from "@/app/dashboard/settings/actions";
import { toast } from "sonner";

interface SupplierSettingsFormProps {
  supplier: {
    id: string;
    storeName: string;
    storeDescription: string | null;
    businessName: string | null;
    country: string | null;
    currency: string | null;
    stripeAccountStatus: string | null;
    isVerified: boolean | null;
  };
}

export function SupplierSettingsForm({ supplier }: SupplierSettingsFormProps) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      await updateSupplierSettings(formData);
      toast.success("Settings saved");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Verification status */}
      <Card className="border-border">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Verification Status</p>
              <p className="text-xs text-muted-foreground mt-0.5">Your seller account verification</p>
            </div>
            <Badge
              variant="outline"
              className={supplier.isVerified ? "text-green-600 border-green-500/20 bg-green-500/10" : "text-yellow-600 border-yellow-500/20 bg-yellow-500/10"}
            >
              {supplier.isVerified ? (
                <span className="flex items-center gap-1"><CheckCircle className="size-3" /> Verified</span>
              ) : "Pending"}
            </Badge>
          </div>
          {supplier.stripeAccountStatus && (
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
              <p className="text-sm text-muted-foreground">Stripe Connect</p>
              <Badge variant="outline" className="capitalize text-xs">{supplier.stripeAccountStatus}</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store info form */}
      <form onSubmit={handleSubmit}>
        <Card className="border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Store Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="storeName">Store name *</Label>
              <Input id="storeName" name="storeName" defaultValue={supplier.storeName} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storeDescription">Store description</Label>
              <Textarea
                id="storeDescription"
                name="storeDescription"
                defaultValue={supplier.storeDescription ?? ""}
                rows={3}
                placeholder="Describe your store..."
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="businessName">Business name</Label>
              <Input id="businessName" name="businessName" defaultValue={supplier.businessName ?? ""} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input id="country" name="country" defaultValue={supplier.country ?? ""} placeholder="UG" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input id="currency" name="currency" defaultValue={supplier.currency ?? "USD"} placeholder="USD" />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              {loading && <Loader2 className="size-4 animate-spin mr-2" />}
              Save changes
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
