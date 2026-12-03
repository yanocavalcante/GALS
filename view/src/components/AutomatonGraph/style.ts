export const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    padding: "6px 12px",
    background: "#0b1120",
    borderBottom: "1px solid #1e293b",
  },
  label: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 12,
    color: "#94a3b8",
  },
  select: {
    background: "#1e293b",
    color: "#f8fafc",
    border: "1px solid #334155",
    borderRadius: 4,
    padding: "4px 8px",
    fontSize: 12,
  },
  zoomGroup: {
    display: "flex",
    gap: 4,
  },
  zoomBtn: {
    background: "#1e293b",
    color: "#e2e8f0",
    border: "1px solid #334155",
    borderRadius: 4,
    padding: "3px 8px",
    fontSize: 12,
    cursor: "pointer",
  },
  canvas: {
    flex: 1,
    overflow: "auto",
    padding: 16,
  },
};
