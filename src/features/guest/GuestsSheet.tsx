import { useState } from 'react';

import { Button, Sheet, Stepper } from '../../ui/kit';
import { MAX_ROOMS, useStay } from './stay';

export function GuestsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { stay, change } = useStay();
  const [rooms, setRooms] = useState(stay.rooms);
  const [guests, setGuests] = useState(stay.guests);
  return (
    <Sheet open={open} title="Guests and rooms" onClose={onClose} footer={<Button title="Done" onPress={() => { change({ rooms, guests }); onClose(); }} />}>
      <Stepper label="Guests" value={guests} onChange={setGuests} max={12} min={rooms} />
      <Stepper label="Rooms" value={rooms} onChange={(n) => { setRooms(n); setGuests(Math.max(guests, n)); }} max={MAX_ROOMS} />
    </Sheet>
  );
}
