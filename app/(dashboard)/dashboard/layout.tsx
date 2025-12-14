import { ReactNode } from "react";
import Providers from "../../../components/layout/providers";

export default function DashboardRootLayout({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>;
}

