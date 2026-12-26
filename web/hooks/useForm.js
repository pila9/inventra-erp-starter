"use client";

import { useState } from "react";

/** Form state plus helpers for single fields and repeating rows (line items). */
export function useForm(initialValues) {
  const [form, setForm] = useState(initialValues);

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  /** Spread onto a text input or select: `<input {...bind("name")} />` */
  const bind = (field) => ({ value: form[field], onChange: (event) => setField(field, event.target.value) });

  const setList = (list, update) => setForm((current) => ({ ...current, [list]: update(current[list]) }));
  const addRow = (list, row) => setList(list, (rows) => [...rows, row]);
  const removeRow = (list, index) => setList(list, (rows) => rows.filter((_, position) => position !== index));
  const updateRow = (list, index, field, value) =>
    setList(list, (rows) => rows.map((row, position) => (position === index ? { ...row, [field]: value } : row)));

  return { form, setForm, setField, bind, addRow, removeRow, updateRow };
}
