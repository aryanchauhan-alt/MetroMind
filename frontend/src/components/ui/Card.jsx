import clsx from 'clsx'

function Card({ children, className, title, subtitle, actions, ...props }) {
  return (
    <div
      className={clsx(
        'bg-metro-darker rounded-xl border border-gray-800',
        'transition-all duration-200',
        className
      )}
      {...props}
    >
      {(title || actions) && (
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div>
            {title && (
              <h3 className="font-semibold text-white">{title}</h3>
            )}
            {subtitle && (
              <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2">{actions}</div>
          )}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  )
}

function CardGrid({ children, cols = 3, className }) {
  return (
    <div
      className={clsx(
        'grid gap-4',
        {
          'grid-cols-1': cols === 1,
          'grid-cols-1 md:grid-cols-2': cols === 2,
          'grid-cols-1 md:grid-cols-2 lg:grid-cols-3': cols === 3,
          'grid-cols-1 md:grid-cols-2 lg:grid-cols-4': cols === 4,
        },
        className
      )}
    >
      {children}
    </div>
  )
}

Card.Grid = CardGrid

export default Card
