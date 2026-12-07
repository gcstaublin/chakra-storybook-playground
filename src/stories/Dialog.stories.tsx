import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog, type DialogSize } from "../components/Dialog/Dialog";
import { Button } from "../components/Button/Button";
import { Input } from "../components/Input/Input";

const meta: Meta<typeof Dialog> = {
  title: "Components/Dialog",
  component: Dialog,
};

export default meta;
type Story = StoryObj<typeof Dialog>;

/** Destructive confirmation: alertdialog, focus starts on the safe action. */
function ConfirmDialogDemo() {
  const [open, setOpen] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open Dialog</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Confirm action"
        size="sm"
        role="alertdialog"
        description="Are you sure you want to proceed? This action cannot be undone."
        initialFocusRef={cancelRef}
        footer={
          <>
            <Button ref={cancelRef} variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>Confirm</Button>
          </>
        }
      />
    </>
  );
}

/** No visible title: named with aria-label. Default focus ("first"). */
function NoTitleDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open (no title)</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        aria-label="Notice"
        description="A dialog without a visible title. It is named for screen readers with aria-label."
        footer={<Button onClick={() => setOpen(false)}>OK</Button>}
      />
    </>
  );
}

/** Short form: default focus ("first") lands on the first field. */
function FormDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open (form)</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Rename project"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        {/* Grouped so the label sits close to its field; the dialog body's
            gap spaces this group from any other content. */}
        <div style={{ display: "grid", gap: "var(--ds-space-2)" }}>
          <label htmlFor="project-name">Project name</label>
          <Input id="project-name" defaultValue="Playground" />
        </div>
      </Dialog>
    </>
  );
}

/** Long content: focus the heading so the start is read and stays in view. */
function LongContentDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open (long content)</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Terms of service"
        initialFocus="heading"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Decline</Button>
            <Button onClick={() => setOpen(false)}>Accept</Button>
          </>
        }
      >
        {Array.from({ length: 20 }, (_, i) => (
          <p key={i}>
            Section {i + 1}. The body scrolls inside the dialog while the title and
            actions stay in place.
          </p>
        ))}
      </Dialog>
    </>
  );
}

/** One trigger per size. */
function SizesDemo() {
  // Size is kept after closing so the exit animation runs at the same size.
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<DialogSize>("md");
  const sizes: DialogSize[] = ["sm", "md", "lg", "full"];
  return (
    <>
      <div style={{ display: "flex", gap: 12 }}>
        {sizes.map((s) => (
          <Button
            key={s}
            variant="secondary"
            onClick={() => {
              setSize(s);
              setOpen(true);
            }}
          >
            Open {s}
          </Button>
        ))}
      </div>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        size={size}
        title={`Size: ${size}`}
        description="sm suits confirmations, md is the default, lg suits forms and richer content, and full covers the viewport."
        footer={<Button onClick={() => setOpen(false)}>Close</Button>}
      />
    </>
  );
}

export const Interactive: Story = { render: () => <ConfirmDialogDemo /> };

export const Sizes: Story = { render: () => <SizesDemo /> };

export const NoTitle: Story = { render: () => <NoTitleDemo /> };

export const Form: Story = { render: () => <FormDemo /> };

export const LongContent: Story = { render: () => <LongContentDemo /> };
