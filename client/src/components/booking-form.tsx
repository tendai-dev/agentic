import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Settings } from 'lucide-react';
import { useLocation } from 'wouter';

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
  const [, setLocation] = useLocation();

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check if platform is configured
  const { data: platformConfigs = [] } = useQuery<any[]>({
    queryKey: ['/api/platform-config', userId],
  });

  const hasActiveConnection = platformConfigs.some((config: any) => config.isConnected);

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

  const handleConfigurePlatform = () => {
    setLocation('/settings');
  };

  return (
    <Card data-testid="booking-form">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold">Setup New Booking</CardTitle>
          <Button
            variant="outline"
            onClick={handleConfigurePlatform}
            data-testid="button-configure-platform"
          >
            <Settings className="w-4 h-4 mr-2" />
            Configure Platform
          </Button>
        </div>
        
        {!hasActiveConnection && (
          <div className="bg-orange-50 p-3 rounded-lg text-sm text-orange-800 border border-orange-200">
            <p className="font-semibold">⚠️ Platform not configured</p>
            <p>You need to configure your tennis booking platform credentials before creating booking requests.</p>
          </div>
        )}
        
        <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800">
          <p><strong>📅 Booking Window:</strong> Courts open 1 week in advance at 07:00</p>
          <p><strong>⏰ Slot Duration:</strong> 1h30 intervals from 08:30 to 22:00</p>
          <p><strong>🏟️ Available Courts:</strong> Courts 4, 5, and 7 only</p>
        </div>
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
                min={new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                max={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
              />
              {preferredDate && (
                <p className="text-xs text-green-600">
                  📅 Booking opens: {new Date(new Date(preferredDate).getTime() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString()} at 07:00
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredTime">Preferred Time</Label>
              <Select value={preferredTime} onValueChange={setPreferredTime} required>
                <SelectTrigger data-testid="select-preferred-time">
                  <SelectValue placeholder="Select time slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="08:30-10:00">08:30 - 10:00</SelectItem>
                  <SelectItem value="10:00-11:30">10:00 - 11:30</SelectItem>
                  <SelectItem value="11:30-13:00">11:30 - 13:00</SelectItem>
                  <SelectItem value="13:00-14:30">13:00 - 14:30</SelectItem>
                  <SelectItem value="14:30-16:00">14:30 - 16:00</SelectItem>
                  <SelectItem value="16:00-17:30">16:00 - 17:30</SelectItem>
                  <SelectItem value="17:30-19:00" className="text-amber-600">17:30 - 19:00 🔥 (High Demand)</SelectItem>
                  <SelectItem value="19:00-20:30" className="text-red-600">19:00 - 20:30 🔥🔥 (Very High Demand)</SelectItem>
                  <SelectItem value="20:30-22:00" className="text-red-600">20:30 - 22:00 🔥🔥 (Very High Demand)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="courtType">Court Preference</Label>
              <Select value={courtType} onValueChange={setCourtType} required>
                <SelectTrigger data-testid="select-court-type">
                  <SelectValue placeholder="Select court preference" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Court 4">Court 4</SelectItem>
                  <SelectItem value="Court 5">Court 5</SelectItem>
                  <SelectItem value="Court 7">Court 7</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="backupTime">Backup Time (Optional)</Label>
              <Select value={backupTime} onValueChange={setBackupTime}>
                <SelectTrigger data-testid="select-backup-time">
                  <SelectValue placeholder="Select backup time slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No backup time</SelectItem>
                  <SelectItem value="08:30-10:00">08:30 - 10:00</SelectItem>
                  <SelectItem value="10:00-11:30">10:00 - 11:30</SelectItem>
                  <SelectItem value="11:30-13:00">11:30 - 13:00</SelectItem>
                  <SelectItem value="13:00-14:30">13:00 - 14:30</SelectItem>
                  <SelectItem value="14:30-16:00">14:30 - 16:00</SelectItem>
                  <SelectItem value="16:00-17:30">16:00 - 17:30</SelectItem>
                  <SelectItem value="17:30-19:00">17:30 - 19:00</SelectItem>
                  <SelectItem value="19:00-20:30">19:00 - 20:30</SelectItem>
                  <SelectItem value="20:30-22:00">20:30 - 22:00</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="flex-1 h-px bg-border"></div>
              <span className="text-sm text-muted-foreground">Platform Credentials (Optional)</span>
              <div className="flex-1 h-px bg-border"></div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">Tennis Club Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your tennis club username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  data-testid="input-username"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Tennis Club Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your tennis club password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-password"
                />
              </div>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={createBookingMutation.isPending}
            data-testid="button-create-booking"
          >
            {createBookingMutation.isPending ? 'Creating...' : 'Create Booking Request'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
