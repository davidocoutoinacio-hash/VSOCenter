export type ActionEntry = { field: string; value: any };

export type ActionRow =
  | { id: string; kind: "comment"; text: string; isPublic: boolean }
  | { id: string; kind: "status"; value: string }
  | { id: string; kind: "group_id"; value: string }
  | { id: string; kind: "brand_id"; value: string }
  | { id: string; kind: "assignee_id"; value: string }
  | { id: string; kind: "priority"; value: string }
  | { id: string; kind: "current_tags"; value: string }
  | { id: string; kind: "custom"; field: string; value: string };

let seq = 0;
function newId() {
  seq += 1;
  return `row-${seq}-${Date.now()}`;
}

export function newActionRow(kind: ActionRow["kind"]): ActionRow {
  const id = newId();
  switch (kind) {
    case "comment":
      return { id, kind, text: "", isPublic: false };
    case "current_tags":
      return { id, kind, value: "" };
    default:
      return { id, kind, value: "" } as ActionRow;
  }
}

export function actionsToRows(actions: ActionEntry[]): ActionRow[] {
  const rows: ActionRow[] = [];
  const commentValue = actions.find((a) => a.field === "comment_value_html");
  const commentMode = actions.find((a) => a.field === "comment_mode_is_public");
  if (commentValue) {
    rows.push({
      id: newId(),
      kind: "comment",
      text: String(commentValue.value ?? ""),
      isPublic: commentMode ? commentMode.value === true || commentMode.value === "true" : false,
    });
  }
  const KNOWN = new Set(["status", "group_id", "brand_id", "assignee_id", "priority", "current_tags"]);
  for (const a of actions) {
    if (a.field === "comment_value_html" || a.field === "comment_mode_is_public") continue;
    if (KNOWN.has(a.field)) {
      rows.push({ id: newId(), kind: a.field as any, value: String(a.value ?? "") });
    } else {
      rows.push({ id: newId(), kind: "custom", field: a.field, value: String(a.value ?? "") });
    }
  }
  return rows;
}

export function rowsToActions(rows: ActionRow[]): ActionEntry[] {
  const out: ActionEntry[] = [];
  for (const row of rows) {
    if (row.kind === "comment") {
      if (!row.text.trim()) continue;
      out.push({ field: "comment_value_html", value: row.text });
      out.push({ field: "comment_mode_is_public", value: row.isPublic ? "true" : "false" });
    } else if (row.kind === "custom") {
      if (!row.field.trim()) continue;
      out.push({ field: row.field.trim(), value: row.value });
    } else {
      if (row.value === "") continue;
      out.push({ field: row.kind, value: row.value });
    }
  }
  return out;
}
