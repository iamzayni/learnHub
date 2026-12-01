export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="loading-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p style={{ margin: 0, fontWeight: 500 }}>{message}</p>
    </div>
  );
}
