export const ROWS = 6
export const COLUMNS = 7
export type Player = 'red' | 'yellow'
export type Cell = Player | null
export type Board = Cell[][]
export type Position = { row: number; column: number }

export function newBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLUMNS).fill(null))
}

export function dropDisc(board: Board, column: number, player: Player): { board: Board; position: Position } | null {
  if (!Number.isInteger(column) || column < 0 || column >= COLUMNS) return null
  const row = board.findLastIndex((cells) => cells[column] === null)
  if (row < 0) return null
  const next = board.map((cells) => [...cells])
  next[row]![column] = player
  return { board: next, position: { row, column } }
}

export function winningLine(board: Board, position: Position): Position[] {
  const player = board[position.row]?.[position.column]
  if (!player) return []
  for (const [rowStep, columnStep] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
    const line: Position[] = [position]
    for (const direction of [-1, 1]) {
      let row = position.row + rowStep * direction
      let column = position.column + columnStep * direction
      while (board[row]?.[column] === player) {
        line.push({ row, column })
        row += rowStep * direction
        column += columnStep * direction
      }
    }
    if (line.length >= 4) return line
  }
  return []
}

export function isDraw(board: Board): boolean {
  return board[0]!.every((cell) => cell !== null)
}
