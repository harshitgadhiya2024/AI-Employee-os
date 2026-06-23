import clsx from "clsx";
import type { TaskStatus } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  pending:     "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-100 text-blue-700",
  review:      "bg-yellow-100 text-yellow-700",
  done:        "bg-green-100 text-green-700",
  failed:      "bg-red-100 text-red-700",
  up:          "bg-green-100 text-green-700",
  down:        "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={clsx("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium", STATUS_STYLES[status] || "bg-gray-100 text-gray-600")}>
      {status.replace("_", " ")}
    </span>
  );
}
