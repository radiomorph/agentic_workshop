import { useGame } from './hooks/useGame';
import { LandingPage } from './components/LandingPage';
import { CategorySelect } from './components/CategorySelect';
import { GameBoard } from './components/GameBoard';

function App() {
  const { state, beginSetup, startGame, toggleSquare, fillSquareByWord, resetGame } = useGame();

  if (state.status === 'idle') {
    return <LandingPage onStart={beginSetup} />;
  }
  if (state.status === 'setup') {
    return <CategorySelect onSelect={startGame} />;
  }
  return (
    <GameBoard
      state={state}
      onToggleSquare={toggleSquare}
      onFillSquareByWord={fillSquareByWord}
      onReset={resetGame}
    />
  );
}

export default App;
