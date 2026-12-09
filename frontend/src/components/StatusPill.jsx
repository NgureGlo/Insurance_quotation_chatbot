function StatusPill({ status }) {
  return (
    <span className={`status-pill ${String(status).toLowerCase()}`}>
      {status}
    </span>
  );
}

export default StatusPill;
