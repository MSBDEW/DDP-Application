import { useEffect, useState } from 'react';

/** Number box that can be cleared: shows exactly what was typed (no stuck "0", no "0100"); an empty box counts as 0. */
export function NumInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { if ((text === '' ? 0 : Number(text)) !== value) setText(String(value)); }, [value]);
  return <input inputMode="numeric" value={text} placeholder="0" onFocus={e => e.target.select()}
    onChange={e => { const t = e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''); setText(t); onChange(t === '' ? 0 : Number(t)); }} />;
}
