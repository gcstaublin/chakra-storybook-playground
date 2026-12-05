import { useRef } from "react";
import { Dialog as ChakraDialog, Portal } from "@chakra-ui/react";

interface DialogBaseProps {
  isOpen: boolean;
  onClose: () => void;
  /** Pinned below the body; stays visible when the body scrolls. */
  footer?: React.ReactNode;
  /** Use "alertdialog" for confirmations that interrupt the user. */
  role?: "dialog" | "alertdialog";
  /**
   * Element to focus when the dialog opens. For a destructive confirmation,
   * point this at the safe action (e.g. Cancel). Defaults to the first
   * focusable element.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

// A dialog needs an accessible name: a visible title, or an aria-label when
// there is no title.
export type DialogProps = DialogBaseProps &
  (
    | { title: string; "aria-label"?: never }
    | { title?: undefined; "aria-label": string }
  );

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function Dialog({
  isOpen,
  onClose,
  title,
  footer,
  role = "dialog",
  initialFocusRef,
  children,
  "aria-label": ariaLabel,
}: DialogProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  // Zag's alertdialog focuses its close trigger by default; we don't render
  // one, so without this focus would stay on the page behind the dialog.
  const getInitialFocus = () =>
    initialFocusRef?.current ??
    contentRef.current?.querySelector<HTMLElement>(FOCUSABLE) ??
    contentRef.current;

  return (
    <ChakraDialog.Root
      open={isOpen}
      onOpenChange={(details) => {
        if (!details.open) onClose();
      }}
      role={role}
      initialFocusEl={getInitialFocus}
    >
      <Portal>
        <ChakraDialog.Backdrop />
        <ChakraDialog.Positioner>
          <ChakraDialog.Content
            ref={contentRef}
            aria-label={title ? undefined : ariaLabel}
          >
            {title && (
              <ChakraDialog.Header>
                <ChakraDialog.Title>{title}</ChakraDialog.Title>
              </ChakraDialog.Header>
            )}
            <ChakraDialog.Body>{children}</ChakraDialog.Body>
            {footer && <ChakraDialog.Footer>{footer}</ChakraDialog.Footer>}
          </ChakraDialog.Content>
        </ChakraDialog.Positioner>
      </Portal>
    </ChakraDialog.Root>
  );
}
