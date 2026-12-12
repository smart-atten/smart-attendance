export function selectedScheduleSlots(slots, selectedSlotId) {
  if (!selectedSlotId) return slots;
  const selected = slots.find((slot) => String(slot.slot_id) === String(selectedSlotId));
  return selected ? [selected] : slots;
}
