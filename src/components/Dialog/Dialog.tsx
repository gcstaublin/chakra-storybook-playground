import { useRef } from "react";
import { Dialog as ChakraDialog, Portal } from "@chakra-ui/react";

/**
 * Where focus goes when the dialog opens. Follows the WAI-ARIA APG and
 * Adrian Roselli's guidance: pick by content, never default to a
 * destructive or "I agree" action.
 *
 * - "first":   first focusable control in the body/footer (the close
 *              button is skipped). Good for short forms and simple notices.
 * - "heading": the title. Good for long or content-heavy dialogs, so the
 *              start of the content is read and stays in view.
 * - "dialog":  the dialog container itself.
 *
 * For confirmations, pass initialFocusRef pointing at the safe action.
 */
export type DialogInitialFocus = "first" | "heading" | "dialog";

/**
 * Width of the dialog. sm (400px) suits confirmations, md (560px) is the
 * default, lg (800px) suits forms and richer content. All three shrink to
 * fit small screens. full covers the whole viewport.
 */
export type DialogSize = "sm" | "md" | "lg" | "full";

interface DialogBaseProps {
  isOpen: boolean;
  onClose: () => void;
  size?: DialogSize;
  /** Pinned below the body; stays visible when the body scrolls. */
  footer?: React.ReactNode;
  initialFocus?: DialogInitialFocus;
  /** Specific element to focus on open. Overrides initialFocus. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

// Every dialog needs an accessible name: a visible title, or aria-label.
type DialogNameProps =
  | { title: string; "aria-label"?: never }
  | { title?: undefined; "aria-label": string };

// An alertdialog must reference its message with aria-describedby (APG),
// so it requires a description.
type DialogRoleProps =
  | { role?: "dialog"; description?: React.ReactNode }
  | { role: "alertdialog"; description: React.ReactNode };

export type DialogProps = DialogBaseProps & DialogNameProps & DialogRoleProps;

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  footer,
  size = "md",
  role = "dialog",
  initialFocus = "first",
  initialFocusRef,
  children,
  "aria-label": ariaLabel,
}: DialogProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Always resolved here rather than left to Zag: its alertdialog default
  // targets the close trigger, which "first" deliberately skips.
  const getInitialFocus = (): HTMLElement | null => {
    if (initialFocusRef?.current) return initialFocusRef.current;
    const content = contentRef.current;
    if (!content) return null;
    if (initialFocus === "heading" && titleRef.current) return titleRef.current;
    if (initialFocus === "first") {
      const first = Array.from(content.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
        (el) => el !== closeRef.current,
      );
      return first ?? closeRef.current ?? content;
    }
    return content;
  };

  return (
    <ChakraDialog.Root
      open={isOpen}
      onOpenChange={(details) => {
        if (!details.open) onClose();
      }}
      role={role}
      size={size}
      initialFocusEl={getInitialFocus}
    >
      <Portal>
        <ChakraDialog.Backdrop />
        <ChakraDialog.Positioner>
          <ChakraDialog.Content
            ref={contentRef}
            aria-label={title ? undefined : ariaLabel}
          >
            {/* First in DOM so tab order matches its top-right position. */}
            <ChakraDialog.CloseTrigger ref={closeRef} aria-label="Close">
              <CloseIcon />
            </ChakraDialog.CloseTrigger>
            {title && (
              <ChakraDialog.Header>
                <ChakraDialog.Title
                  ref={titleRef}
                  tabIndex={initialFocus === "heading" ? -1 : undefined}
                >
                  {title}
                </ChakraDialog.Title>
              </ChakraDialog.Header>
            )}
            <ChakraDialog.Body>
              {description && (
                <ChakraDialog.Description>{description}</ChakraDialog.Description>
              )}
              {children}
            </ChakraDialog.Body>
            {footer && <ChakraDialog.Footer>{footer}</ChakraDialog.Footer>}
          </ChakraDialog.Content>
        </ChakraDialog.Positioner>
      </Portal>
    </ChakraDialog.Root>
  );
}
