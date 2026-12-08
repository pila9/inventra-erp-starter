import { AlertTriangle, CircleHelp, Factory } from "lucide-react";
import { DashboardCard } from "./DashboardCard.jsx";

function Operation({ icon: Icon, iconClass, title, description, count, onClick }) {
  return (
    <button className="dashboard-operation" type="button" onClick={onClick}>
      <span className={`operation-icon ${iconClass}`}>
        <Icon size={17} />
      </span>
      <span>
        <b>{title}</b>
        <small>{description}</small>
      </span>
      <strong>{count}</strong>
    </button>
  );
}

export function Operations({ permissions, plannedCount, ticketCount, lowStockCount, onNavigate }) {
  return (
    <DashboardCard
      className="dashboard-operations-card"
      title="Operations"
      description="Items that may need attention."
    >
      {permissions.PRODUCTION && (
        <Operation
          icon={Factory}
          iconClass="production-operation-icon"
          title="Planned production"
          description="Orders waiting to be completed"
          count={plannedCount}
          onClick={() => onNavigate("Production")}
        />
      )}
      {permissions.SUPPORT && (
        <Operation
          icon={CircleHelp}
          iconClass="support-operation-icon"
          title="Active support tickets"
          description="Open or in progress"
          count={ticketCount}
          onClick={() => onNavigate("Support")}
        />
      )}
      {permissions.INVENTORY && (
        <Operation
          icon={AlertTriangle}
          iconClass="stock-operation-icon"
          title="Inventory at risk"
          description="At or below low-stock threshold"
          count={lowStockCount}
          onClick={() => onNavigate("Inventory")}
        />
      )}
    </DashboardCard>
  );
}
