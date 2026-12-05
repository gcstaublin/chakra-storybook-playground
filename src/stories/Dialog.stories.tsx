import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog } from "../components/Dialog/Dialog";
import { Button } from "../components/Button/Button";

const meta: Meta<typeof Dialog> = {
  title: "Components/Dialog",
  component: Dialog,
};

export default meta;
type Story = StoryObj<typeof Dialog>;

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
        initialFocusRef={cancelRef}
        footer={
          <>
            <Button ref={cancelRef} variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>Confirm</Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          Are you sure you want to proceed? This action cannot be undone.
        </p>
      </Dialog>
    </>
  );
}

function NoTitleDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open (no title)</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        aria-label="Notice"
        footer={<Button onClick={() => setOpen(false)}>Close</Button>}
      >
        <p style={{ margin: 0 }}>
          A dialog without a visible title. It is named for screen readers with aria-label.
        </p>
      </Dialog>
    </>
  );
}

function LongContentDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open (long content)</Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Terms of service"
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

export const LongContent: Story = { render: () => <LongContentDemo /> };
