export default function MastheadButton({ onClick }) {
  return (
    <div className="ytsm-reset" style={{ display: 'flex', alignItems: 'center' }}>
      <button
        type="button"
        className="ytSpecButtonShapeNextHost ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM ytSpecButtonShapeNextIconOnlyDefault ytSpecButtonShapeNextEnableBackdropFilterExperiment ytsm-masthead-button"
        onClick={onClick}
        aria-label="Open TubeStack dashboard"
        title="Open TubeStack dashboard"
        style={{ cursor: 'pointer' }}
      >
        <img
          src={chrome.runtime.getURL('assets/icons/icon48.png')}
          style={{ width: 24, height: 24, borderRadius: '4px', display: 'block' }}
          alt=""
        />
      </button>
    </div>
  );
}
