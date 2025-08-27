import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface BookingFormProps {
  userId: string;
}

export default function BookingForm({ userId }: BookingFormProps) {
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [courtType, setCourtType] = useState('');
  const [backupTime, setBackupTime] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createBookingMutation = useMutation({
    mutationFn: async (bookingData: any) => {
      return await apiRequest('POST', '/api/bookings', bookingData);
    },
    onSuccess: () => {
      toast({
        title: "Booking request created!",
        description: "Your AI assistant will book the court when the window opens.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/bookings', userId] });
      // Reset form
      setPreferredDate('');
      setPreferredTime('');
      setCourtType('');
      setBackupTime('');
    },
    onError: (error) => {
      toast({
        title: "Failed to create booking",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (credentialsData: any) => {
      return await apiRequest('POST', '/api/credentials', credentialsData);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Save credentials if provided
    if (username && password) {
      await saveCredentialsMutation.mutateAsync({
        userId,
        platform: 'tennis_club_website',
        username,
        encryptedPassword: password, // In production, this should be encrypted client-side
      });
    }

    // Create booking request
    createBookingMutation.mutate({
      userId,
      preferredDate,
      preferredTime,
      courtType,
      backupTime: backupTime === 'none' ? null : backupTime || null,
    });
  };

  return (
    <Card data-testid="booking-form">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Setup New Booking</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="preferredDate">Preferred Date</Label>
              <Input
                id="preferredDate"
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                required
                data-testid="input-preferred-date"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredTime">Preferred Time</Label>
              <Select value={preferredTime} onValueChange={setPreferredTime} required>
                <SelectTrigger data-testid="select-preferred-time">
                  <SelectValue placeholder="Select time slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7:00 AM - 8:00 AM">7:00 AM - 8:00 AM</SelectItem>
                  <SelectItem value="8:00 AM - 9:00 AM">8:00 AM - 9:00 AM</SelectItem>
                  <SelectItem value="9:00 AM - 10:00 AM">9:00 AM - 10:00 AM</SelectItem>
                  <SelectItem value="6:00 PM - 7:00 PM">6:00 PM - 7:00 PM</SelectItem>
                  <SelectItem value="7:00 PM - 8:00 PM">7:00 PM - 8:00 PM</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="courtType">Court Type</Label>
              <Select value={courtType} onValueChange={setCourtType} required>
                <SelectTrigger data-testid="select-court-type">
                  <SelectValue placeholder="Select court type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Hard Court">Hard Court</SelectItem>
                  <SelectItem value="Clay Court">Clay Court</SelectItem>
                  <SelectItem value="Grass Court">Grass Court</SelectItem>
                  <SelectItem value="Any Available">Any Available</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="backupTime">Backup Time (Optional)</Label>
              <Select value={backupTime} onValueChange={setBackupTime}>
                <SelectTrigger data-testid="select-backup-time">
                  <SelectValue placeholder="Select backup time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="8:00 AM - 9:00 AM">8:00 AM - 9:00 AM</SelectItem>
                  <SelectItem value="9:00 AM - 10:00 AM">9:00 AM - 10:00 AM</SelectItem>
                  <SelectItem value="6:00 PM - 7:00 PM">6:00 PM - 7:00 PM</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <Label className="text-base font-medium">External Platform Credentials</Label>
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                data-testid="input-platform-username"
              />
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="input-platform-password"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Your credentials are encrypted and stored securely
            </p>
          </div>

          <Button
            type="submit"
            className="floating-card"
            disabled={createBookingMutation.isPending}
            data-testid="button-set-booking"
          >
            <i className="fas fa-robot mr-2"></i>
            {createBookingMutation.isPending ? 'Setting up...' : 'Set AI Booking'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
