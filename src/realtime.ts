import { RealtimeClient } from '@supabase/realtime-js'

// The only readable row is {id: true}. The data itself still requires a party session.
export function watchBoard(changed: () => void, connection: (up: boolean) => void) {
  const client = new RealtimeClient('wss://stavqzsjxztwmoqdgfqw.supabase.co/realtime/v1', {
    params: { apikey: 'sb_publishable_EFd4qvCL0ZmuWTnu1_9Geg_JvFE0tO5' },
    heartbeatIntervalMs: 15000,
  })
  const channel = client
    .channel('board-notifications')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'party_signal' }, changed)
    .subscribe((status) => connection(status === 'SUBSCRIBED'))
  return () => {
    void client.removeChannel(channel).finally(() => client.disconnect())
  }
}
