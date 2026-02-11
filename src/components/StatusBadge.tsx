import { OrderStatus } from "@/types/database";

const statusConfig: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "status-pending" },
  preparing: { label: "Preparing", className: "status-preparing" },
  ready: { label: "Ready", className: "status-ready" },
  served: { label: "Served", className: "status-served" },
  cancelled: { label: "Cancelled", className: "status-cancelled" },
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
