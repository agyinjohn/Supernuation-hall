"use client";

import { acceptedMembers, hasPaid, isFull, studentStatus, windowState } from "@/lib/derive";
import { useStore } from "@/lib/store";

/** Everything the student portal needs about the signed-in student. */
export function useMe() {
  const store = useStore();
  const { state, ix, now } = store;
  const me = ix.studentById.get(state.studentSession!)!;
  const group = ix.groupByStudent.get(me.id);
  const invites = ix.invitesByStudent.get(me.id) ?? [];
  const payments = ix.paymentsByStudent.get(me.id) ?? [];
  const status = studentStatus(ix, me);
  const fee = group ? state.settings.fees[group.type] : 0;
  const room = group?.roomId ? ix.roomById.get(group.roomId) : undefined;
  const hold = group?.hold && group.hold.expiresAt > now ? group.hold : undefined;
  const isLeader = group?.leaderId === me.id;
  return {
    ...store,
    me,
    group,
    invites,
    payments,
    status,
    fee,
    room,
    hold,
    isLeader,
    full: group ? isFull(group) : false,
    paid: hasPaid(ix, me.id),
    members: group ? acceptedMembers(group) : [],
    ws: windowState(state, now),
  };
}
