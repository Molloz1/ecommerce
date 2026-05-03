import { Signin } from "@/components/auth/signin";
import { GalleryVerticalEnd } from "lucide-react";

export default function SigninPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <Signin />
      </div>
    </div>
  );
}
