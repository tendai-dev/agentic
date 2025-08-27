import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { BookingRequest } from '@shared/schema';

interface BookingHistoryProps {
  userId: string;
}

export default function BookingHistory({ userId }: BookingHistoryProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bookings = [], isLoading } = useQuery<BookingRequest[]>({
    queryKey: ['/api/bookings', userId],
    enabled: !!userId,
  });

  const cancelBookingMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      return await apiRequest('DELETE', `/api/bookings/${bookingId}`);
    },
    onSuccess: () => {
      toast({
        title: "Booking cancelled",
        description: "Your booking request has been cancelled.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/bookings', userId] });
    },
    onError: (error) => {
      toast({
        title: "Failed to cancel booking",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateBookingMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest('PATCH', `/api/bookings/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookings', userId] });
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      waiting: 'secondary',
      booked: 'default',
      failed: 'destructive',
      cancelled: 'outline',
    };

    const colors: Record<string, string> = {
      waiting: 'bg-accent/10 text-accent border-accent/20',
      booked: 'bg-primary/10 text-primary border-primary/20',
      failed: 'bg-destructive/10 text-destructive border-destructive/20',
      cancelled: 'bg-muted text-muted-foreground',
    };

    return (
      <Badge variant={variants[status] || 'outline'} className={colors[status] || ''}>
        {status === 'waiting' && <><i className="fas fa-clock mr-1"></i>Waiting</>}
        {status === 'booked' && <><i className="fas fa-check-circle mr-1"></i>Booked ✓</>}
        {status === 'failed' && <><i className="fas fa-exclamation-circle mr-1"></i>Failed</>}
        {status === 'cancelled' && <><i className="fas fa-ban mr-1"></i>Cancelled</>}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card data-testid="booking-history-loading">
        <CardContent className="pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="space-y-3">
              <div className="h-12 bg-muted rounded"></div>
              <div className="h-12 bg-muted rounded"></div>
              <div className="h-12 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeBookings = bookings.filter(b => b.status === 'waiting' || b.status === 'booked');
  const completedBookings = bookings.filter(b => b.status === 'failed' || b.status === 'cancelled');

  return (
    <div className="space-y-8" data-testid="booking-history">
      {/* Active Bookings */}
      {activeBookings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Active Booking Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activeBookings.map((booking) => (
                <div
                  key={booking.id}
                  className={`p-4 rounded-lg border ${
                    booking.status === 'waiting' 
                      ? 'bg-accent/10 border-accent/20' 
                      : 'bg-primary/10 border-primary/20'
                  }`}
                  data-testid={`booking-active-${booking.id}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">
                      {booking.preferredDate} • {booking.preferredTime}
                    </span>
                    {getStatusBadge(booking.status)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {booking.courtType}
                    {booking.backupTime && ` • Backup: ${booking.backupTime}`}
                    {booking.courtNumber && ` • Court ${booking.courtNumber}`}
                  </p>
                  {booking.status === 'waiting' && (
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-accent rounded-full pulse-animation"></div>
                        <span className="text-sm text-accent">
                          AI will book when window opens
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cancelBookingMutation.mutate(booking.id)}
                        disabled={cancelBookingMutation.isPending}
                        data-testid={`button-cancel-${booking.id}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                  {booking.status === 'booked' && booking.bookedAt && (
                    <div className="mt-3 text-sm text-primary">
                      <i className="fas fa-check-circle mr-1"></i>
                      Booked at {new Date(booking.bookedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Booking History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Booking History</CardTitle>
        </CardHeader>
        <CardContent>
          {bookings.length === 0 ? (
            <div className="text-center py-8" data-testid="booking-history-empty">
              <i className="fas fa-calendar-alt text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No bookings yet</h3>
              <p className="text-sm text-muted-foreground">
                Create your first booking request to get started
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="booking-history-table">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Time</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Court</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bookings.map((booking) => (
                    <tr key={booking.id} data-testid={`booking-row-${booking.id}`}>
                      <td className="py-3 px-4">{booking.preferredDate}</td>
                      <td className="py-3 px-4">{booking.preferredTime}</td>
                      <td className="py-3 px-4">
                        {booking.courtNumber ? `Court ${booking.courtNumber}` : booking.courtType}
                      </td>
                      <td className="py-3 px-4">{getStatusBadge(booking.status)}</td>
                      <td className="py-3 px-4">
                        {booking.status === 'waiting' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => cancelBookingMutation.mutate(booking.id)}
                            disabled={cancelBookingMutation.isPending}
                            className="text-destructive hover:text-destructive"
                            data-testid={`button-cancel-table-${booking.id}`}
                          >
                            Cancel
                          </Button>
                        )}
                        {booking.status === 'booked' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              // In production, this would create a new booking with same preferences
                              toast({
                                title: "Feature coming soon",
                                description: "Book again functionality will be available soon.",
                              });
                            }}
                            className="text-primary hover:text-primary"
                            data-testid={`button-book-again-${booking.id}`}
                          >
                            Book Again
                          </Button>
                        )}
                        {booking.status === 'failed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateBookingMutation.mutate({ id: booking.id, status: 'waiting' })}
                            disabled={updateBookingMutation.isPending}
                            className="text-primary hover:text-primary"
                            data-testid={`button-retry-${booking.id}`}
                          >
                            Retry
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
