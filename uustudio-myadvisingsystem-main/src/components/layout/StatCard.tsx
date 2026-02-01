import { ReactNode, ComponentType } from 'react';
import { cn } from '@/lib/utils';
import { LucideProps } from 'lucide-react';

interface StatCardProps {
  icon?: ReactNode;
  Icon?: ComponentType<LucideProps>;
  value: number | string;
  label?: string;
  title?: string;
  trend?: {
    value: number;
    positive: boolean;
  };
  className?: string;
  iconClassName?: string;
  iconColor?: string;
}

export function StatCard({ icon, Icon, value, label, title, trend, className, iconClassName, iconColor }: StatCardProps) {
  const displayLabel = label || title;
  
  return (
    <div className={cn("stat-card", className)}>
      <div className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
        iconClassName || "bg-primary/10 text-primary"
      )}>
        {Icon ? <Icon className={cn("h-6 w-6", iconColor)} /> : icon}
      </div>
      <div className="text-3xl font-bold text-foreground mb-1">
        {value}
      </div>
      {displayLabel && (
        <div className="text-muted-foreground text-sm">
          {displayLabel}
        </div>
      )}
      {trend && (
        <div className={cn(
          "text-xs mt-2 flex items-center gap-1",
          trend.positive ? "text-emerald-600" : "text-red-600"
        )}>
          <span>{trend.positive ? '↑' : '↓'}</span>
          <span>{Math.abs(trend.value)}% จากเมื่อวาน</span>
        </div>
      )}
    </div>
  );
}
