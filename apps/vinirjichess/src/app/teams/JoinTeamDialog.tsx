"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/Dialog";

/** For players who were given the code rather than the full link. */
export function JoinTeamDialog({ onJoined }: { onJoined: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inviteCode, setInviteCode] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { team, alreadyMember, alreadyPending } = await apiFetch<{
        team: { name: string };
        alreadyMember: boolean;
        alreadyPending: boolean;
      }>("/api/teams/join", {
        method: "POST",
        body: JSON.stringify({ inviteCode }),
      });

      toast.success(
        alreadyMember
          ? `Already in ${team.name}`
          : alreadyPending
            ? `Still waiting for your coach to approve you for ${team.name}`
            : `Asked to join ${team.name} — waiting for your coach`,
      );
      setOpen(false);
      setInviteCode("");
      onJoined();
    } catch (err) {
      toast.error("Could not join", { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <LogIn className="h-4 w-4" aria-hidden />
          Join with code
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Join a team</DialogTitle>
            <DialogDescription>
              Enter the code your coach gave you. They still need to approve
              you before you can enter tournaments.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Input
              required
              label="Invite code"
              placeholder="ABCD2345"
              autoCapitalize="characters"
              className="font-mono uppercase tracking-widest"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Ask to join
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
