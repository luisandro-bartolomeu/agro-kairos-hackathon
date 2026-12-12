import AppLink from './AppLink.jsx';
import { buttonClasses } from './buttonStyles.js';
import { ArrowIcon } from './icons.jsx';

/** Ligação com aspecto de botão. Usa-se para navegar; acções usam <Button>. */
export default function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  withArrow = true,
  className = '',
  children,
  ...rest
}) {
  return (
    <AppLink to={to} className={buttonClasses({ variant, size, className })} {...rest}>
      <span>{children}</span>
      {withArrow ? (
        variant === 'primary' ? (
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15">
            <ArrowIcon className="size-3.5" />
          </span>
        ) : (
          <ArrowIcon className="size-4 shrink-0" />
        )
      ) : null}
    </AppLink>
  );
}
