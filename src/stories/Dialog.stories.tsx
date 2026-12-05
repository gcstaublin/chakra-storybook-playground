import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog } from "../components/Dialog/Dialog";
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
        <label htmlFor="project-name" style={{ display: "block", marginBottom: 8 }}>
          Project name
        </label>
        <Input id="project-name" defaultValue="Playground" />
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
          <p key={i} style={{ margin: "0 0 16px" }}>
            Section {i + 1}. The body scrolls inside the dialog while the title and
            actions stay in place.
          </p>
        ))}
      </Dialog>
    </>
  );
}

export const Interactive: Story = { render: () => <ConfirmDialogDemo /> };

export const NoTitle: Story = { render: () => <NoTitleDemo /> };

export const Form: Story = { render: () => <FormDemo /> };

export const LongContent: Story = { render: () => <LongContentDemo /> };
