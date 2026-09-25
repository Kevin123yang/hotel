function RequestState({ loading, error, onRetry }) {
  if (loading) {
    return (
      <section className="state-card" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        正在读取房态…
      </section>
    );
  }

  if (error) {
    return (
      <section className="state-card error-card" role="alert">
        <div>
          <strong>暂时无法获取房态</strong>
          <p>{error}</p>
          <small>请确认后端已在 http://localhost:3001 运行。</small>
        </div>
        <button type="button" onClick={onRetry}>重新加载</button>
      </section>
    );
  }

  return null;
}

export default RequestState;

