import { boot } from '@renderer/boot'
import { RoomApp } from './live/RoomApp'

export const bootRoom = (roomId: string) => boot(<RoomApp roomId={roomId} />)
