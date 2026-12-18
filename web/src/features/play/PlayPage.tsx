import { useLocation, useParams } from 'react-router-dom'
import { CreateRoomForm } from './components/CreateRoomForm'
import { RoomPage } from './RoomPage'

export function PlayPage() {
  const { roomId } = useParams()
  const location = useLocation()
  const hostToken = (location.state as { hostToken?: string } | null)?.hostToken
  return roomId ? <RoomPage key={roomId} roomId={roomId} initialHostToken={hostToken} /> : <CreateRoomForm />
}
