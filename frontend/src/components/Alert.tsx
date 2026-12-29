import type { HTMLAttributes, ReactNode } from 'react'

export type AlertVariant = 'default' | 'warning' | 'error' | 'success' | 'info'
export type AlertSize = 'sm' | 'lg'

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant
  size?: AlertSize
  icon?: ReactNode
  action?: ReactNode
  layout?: 'row' | 'complex'
}

export function Alert({
  className = '',
  variant = 'default',
  size = 'sm',
  icon,
  action,
  layout = 'row',
  children,
  ...props
}: AlertProps) {
  return (
    <div
      role="alert"
      data-variant={variant}
      data-size={size}
      className={`ui-alert ${className}`.trim()}
      {...props}
    >
      {layout === 'row' ? (
        <div className="ui-alert-row">
          <div className="ui-alert-main">
            {icon && <span className="ui-alert-icon">{icon}</span>}
            <div className="ui-alert-body">{children}</div>
          </div>
          {action && <div className="ui-alert-action">{action}</div>}
        </div>
      ) : (
        <div className="ui-alert-complex">
          {icon && <span className="ui-alert-icon">{icon}</span>}
          <div className="ui-alert-body">{children}</div>
          {action && <div className="ui-alert-action">{action}</div>}
        </div>
      )}
    </div>
  )
}

export function CircleCheckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

export default Alert
