"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Button } from "@/components/ui/Button";
import { Input, SelectField } from "@/components/ui/Input";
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

import { TIME_CONTROLS, defaultStartLocal, isPastStart, toDatetimeLocalValue } from "@/lib/countdown";
import { MAX_TOURNAMENT_PLAYERS } from "@/lib/capacity";

export function CreateTournamentDialog({
  teamId,
  onCreated,
}: {
  teamId: string;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    startsAt: defaultStartLocal(),
    timeControlIndex: "2",
    totalRounds: "5",
    maxPlayers: "16",
    roundIntervalMs: "15000",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPastStart(form.startsAt)) {
      toast.error("Pick a start time in the future.");
      return;
    }
    setSaving(true);
    const tc = TIME_CONTROLS[Number(form.timeControlIndex)];
    try {
      await apiFetch(`/api/teams/${teamId}/tournaments`, {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          startsAt: new Date(form.startsAt).toISOString(),
          initial: tc.initial,
          increment: tc.increment,
          totalRounds: Number(form.totalRounds),
          maxPlayers: Number(form.maxPlayers),
          roundIntervalMs: Number(form.roundIntervalMs),
        }),
      });
      toast.success("Tournament created");
      setOpen(false);
      setForm((f) => ({ ...f, name: "", description: "" }));
      onCreated();
    } catch (err) {
      toast.error("Could not create tournament", { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" aria-hidden />
          New tournament
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>New Swiss tournament</DialogTitle>
            <DialogDescription>
              Set when boards open. Team members can join the field only after that
              time — you are left off unless you join yourself. Seat limit is a cap,
              not the roster size. Same-score players meet (Dutch pairing).
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Input
              required
              label="Name"
              placeholder="Sunday Rapid"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Description"
              hint="Optional"
              placeholder="Five rounds, all welcome"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <Input
              required
              type="datetime-local"
              label="Starts at"
              min={toDatetimeLocalValue(new Date())}
              error={
                isPastStart(form.startsAt)
                  ? "Pick a time that has not already passed."
                  : undefined
              }
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
            <SelectField
              label="Time control"
              value={form.timeControlIndex}
              onChange={(e) => setForm({ ...form, timeControlIndex: e.target.value })}
            >
              {TIME_CONTROLS.map((tc, i) => (
                <option key={tc.label} value={i}>
                  {tc.label}
                </option>
              ))}
            </SelectField>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                min={1}
                max={15}
                label="Rounds"
                hint="5 suits most groups"
                value={form.totalRounds}
                onChange={(e) => setForm({ ...form, totalRounds: e.target.value })}
              />
              <Input
                type="number"
                min={2}
                max={MAX_TOURNAMENT_PLAYERS}
                label="Player limit"
                hint={`Up to ${MAX_TOURNAMENT_PLAYERS} seats · 200 boards`}
                value={form.maxPlayers}
                onChange={(e) => setForm({ ...form, maxPlayers: e.target.value })}
              />
            </div>
            <SelectField
              label="Next round"
              hint="Pause after every game in the round is done"
              value={form.roundIntervalMs}
              onChange={(e) => setForm({ ...form, roundIntervalMs: e.target.value })}
            >
              <option value="3000">Pair as soon as the round ends</option>
              <option value="15000">Wait 15 seconds</option>
              <option value="60000">Wait 1 minute</option>
              <option value="0">I’ll pair each round myself</option>
            </SelectField>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
