import type { ReactNode, Ref } from "react";
import { X, type LucideIcon } from "lucide-react";

export function EditorDialog({
  title,
  icon: Icon,
  detail,
  className,
  close,
  dismissOnBackdrop = false,
  focusClose = false,
  ref,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  detail?: ReactNode;
  className: string;
  close: () => void;
  dismissOnBackdrop?: boolean;
  focusClose?: boolean;
  ref?: Ref<HTMLElement>;
  children: ReactNode;
}) {
  return (
    <div className="overlay" onClick={dismissOnBackdrop ? close : undefined}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`editorDialog ${className}`}
        onClick={(ev) => ev.stopPropagation()}
      >
        <h3 className="dialogTitle">
          {Icon && <Icon />}
          {title}
          {detail && <small>{detail}</small>}
          <button
            type="button"
            title="閉じる"
            autoFocus={focusClose}
            onClick={close}
          >
            <X />
          </button>
        </h3>
        {children}
      </section>
    </div>
  );
}
