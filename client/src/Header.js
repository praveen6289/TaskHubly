function Header({ title, subtitle, onAction }) {
  return (
    <header>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {onAction && <button onClick={onAction}>Test Callback</button>}
    </header>
  );
}

export default Header;
