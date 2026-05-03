import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { User, Shield, Bell, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DeleteAccountButton } from "@/components/account/delete-account-button";
import { db } from "@/db";
import { onboardingTable } from "@/dbs/schema";
import { eq } from "drizzle-orm";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [onboarding] = await db
    .select({ userType: onboardingTable.userType })
    .from(onboardingTable)
    .where(eq(onboardingTable.userId, session.user.id))
    .limit(1);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
        userType={onboarding?.userType as "buyer" | "seller" | null}
      />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/marketplace"><ArrowLeft className="size-4" /></Link>
          </Button>
          <h1 className="text-2xl font-semibold">Account</h1>
        </div>

        <div className="space-y-5">
          {/* Profile */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="size-4" /> Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                {session.user.image ? (
                  <img src={session.user.image} alt={session.user.name} className="size-16 rounded-full object-cover" />
                ) : (
                  <div className="size-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-semibold">
                    {session.user.name[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold">{session.user.name}</p>
                  <p className="text-sm text-muted-foreground">{session.user.email}</p>
                  <Badge variant="secondary" className="mt-1 capitalize text-xs">
                    {onboarding?.userType ?? "member"}
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Email verified</p>
                  <p className="font-medium mt-0.5">{session.user.emailVerified ? "Yes" : "No"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">2FA enabled</p>
                  <p className="font-medium mt-0.5">{session.user.twoFactorEnabled ? "Yes" : "No"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Danger zone */}
          <Card className="border-destructive/30">
            <CardHeader className="pb-4">
              <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Delete account</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Permanently delete your account and all data</p>
                </div>
                <DeleteAccountButton />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
