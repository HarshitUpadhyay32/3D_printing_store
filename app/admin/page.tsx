import { Box, FileBox, PackageCheck, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Single-seller studio portal protected by middleware and server-side
          role checks.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Box className="size-4" aria-hidden="true" />
              Products
            </CardDescription>
            <CardTitle className="text-2xl">Phase 5</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Catalog &amp; variant management
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <PackageCheck className="size-4" aria-hidden="true" />
              Orders
            </CardDescription>
            <CardTitle className="text-2xl">Phase 5</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Fulfilment &amp; Shiprocket labels
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <FileBox className="size-4" aria-hidden="true" />
              Custom Quotes
            </CardDescription>
            <CardTitle className="text-2xl">Phase 6</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Signed STL/OBJ/3MF review
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Auth &amp; RLS
            </CardDescription>
            <CardTitle className="text-2xl">Active</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Middleware + server role verified
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
