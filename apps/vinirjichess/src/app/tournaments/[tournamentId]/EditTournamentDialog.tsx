"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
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
import {
  TIME_CONTROLS,
  isPastStart,
  timeControlIndexOf,
  toDatetimeLocalValue,
} from "@/lib/countdown";
import { MAX_TOURNAMENT_PLAYERS } from "@/lib/capacity";
import type { Tournament } from "@/server/types/Tournament";

export function EditTournamentDialog({
  tournament,
  onSaved,
}: {
  tournament: Tournament;
  onSaved: () => void;
}) {
  const locked = tournament.currentRound > 0;
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => formFrom(tournament));

  useEffect(() => {
    if (open) setForm(formFrom(tournament));
  }, [open, tournament]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locked && isPastStart(form.startsAt)) {
      toast.error("Pick a start time in the future.");
      return;
    }
    setSaving(true);
    const tc = TIME_CONTROLS[Number(form.timeControlIndex)] ?? TIME_CONTROLS[2];
    try {
      await apiFetch(`/api/tournaments/${tournament.tournamentId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          maxPlayers: Number(form.maxPlayers),
          roundIntervalMs: Number(form.roundIntervalMs),
          ...(locked
            ? {}
            : {
                startsAt: new Date(form.startsAt).toISOString(),
                initial: tc.initial,
                increment: tc.increment,
                totalRounds: Number(form.totalRounds),
              }),
        }),
      });
      toast.success("Tournament updated");
      setOpen(false);
      onSaved();
    } catch (err) {
      toast.error("Could not update the tournament", { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden />
          Reschedule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Reschedule tournament</DialogTitle>
            <DialogDescription>
              {locked
                ? "A round has already been paired, so the start time, time control, and number of rounds stay as they are."
                : "Players see the new start time on the countdown as soon as you save."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Input
              required
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Description"
              hint="Optional"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <Input
              required
              type="datetime-local"
              label="Starts at"
              disabled={locked}
              min={toDatetimeLocalValue(new Date())}
              error={
                !locked && isPastStart(form.startsAt)
                  ? "Pick a time that has not already passed."
                  : undefined
              }
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
            <SelectField
              label="Time control"
              disabled={locked}
              value={form.timeControlIndex || "2"}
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
                disabled={locked}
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
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function formFrom(tournament: Tournament) {
  return {
    name: tournament.name,
    description: tournament.description ?? "",
    startsAt: toDatetimeLocalValue(tournament.startsAt),
    timeControlIndex: timeControlIndexOf(tournament.timeControl) || "2",
    totalRounds: String(tournament.totalRounds),
    maxPlayers: String(tournament.maxPlayers),
    roundIntervalMs: String(tournament.roundIntervalMs ?? 15_000),
  };
}
