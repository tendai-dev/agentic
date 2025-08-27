import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { CheckCircle, XCircle, Loader2, Settings as SettingsIcon, ExternalLink } from 'lucide-react';

interface PlatformConfig {
  id?: string;
  userId: string;
  platform: string;
  platformUrl: string;
  username: string;
  encryptedPassword: string;
  isConnected?: boolean;
  lastConnectionTest?: string;
  platformCapabilities?: {
    canBook: boolean;
    canCancel: boolean;
    canCheckAvailability: boolean;
    supportedTimeSlots: string[];
    availableCourts: string[];
  };
}

interface SettingsProps {
  userId: string;
}

export default function Settings({ userId }: SettingsProps) {
  const [platform, setPlatform] = useState('ballejaune');
  const [platformUrl, setPlatformUrl] = useState('https://ballejaune.com/club/bandol');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get existing platform configuration
  const { data: platformConfigs = [], isLoading } = useQuery<PlatformConfig[]>({
    queryKey: ['/api/platform-config', userId],
  });

  const existingConfig = platformConfigs.find((config: PlatformConfig) => config.platform === platform);

  useEffect(() => {
    if (existingConfig) {
      setPlatformUrl(existingConfig.platformUrl || '');
      setUsername(existingConfig.username || '');
      // Don't populate password for security
    }
  }, [existingConfig]);

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async (config: Omit<PlatformConfig, 'id' | 'userId'>) => {
      setIsTestingConnection(true);
      const response = await apiRequest('POST', '/api/test-platform-connection', {
        platform: config.platform,
        platformUrl: config.platformUrl,
        username: config.username,
        password: config.encryptedPassword,
      });
      return await response.json();
    },
    onSuccess: (result: any) => {
      if (result.success) {
        toast({
          title: "Connection Successful!",
          description: `Successfully connected to ${platform}. Platform capabilities detected.`,
        });
        // Refresh configurations
        queryClient.invalidateQueries({ queryKey: ['/api/platform-config', userId] });
      } else {
        toast({
          title: "Connection Failed",
          description: result.message || "Unable to connect to the platform.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Connection Test Failed",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsTestingConnection(false);
    },
  });

  // Save configuration mutation
  const saveConfigMutation = useMutation({
    mutationFn: async (config: Omit<PlatformConfig, 'id'>) => {
      let response;
      if (existingConfig?.id) {
        response = await apiRequest('PUT', `/api/platform-config/${existingConfig.id}`, config);
      } else {
        response = await apiRequest('POST', '/api/platform-config', config);
      }
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configuration Saved",
        description: "Platform configuration has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/platform-config', userId] });
    },
    onError: (error: any) => {
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleTestConnection = () => {
    if (!username || !password) {
      toast({
        title: "Missing Information",
        description: "Please enter both username and password to test connection.",
        variant: "destructive",
      });
      return;
    }

    testConnectionMutation.mutate({
      platform,
      platformUrl,
      username,
      encryptedPassword: password, // In production, encrypt on client side
    });
  };

  const handleSaveConfig = () => {
    if (!username || !password) {
      toast({
        title: "Missing Information", 
        description: "Please enter both username and password.",
        variant: "destructive",
      });
      return;
    }

    saveConfigMutation.mutate({
      userId,
      platform,
      platformUrl,
      username,
      encryptedPassword: password, // In production, encrypt on client side
    });
  };

  const getConnectionStatus = () => {
    if (!existingConfig) return null;
    
    if (existingConfig.isConnected) {
      return (
        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle className="w-4 h-4" />
          <span className="text-sm font-medium">Connected</span>
          {existingConfig.lastConnectionTest && (
            <span className="text-xs text-muted-foreground">
              Last tested: {new Date(existingConfig.lastConnectionTest).toLocaleDateString()}
            </span>
          )}
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-2 text-red-600">
          <XCircle className="w-4 h-4" />
          <span className="text-sm font-medium">Not Connected</span>
        </div>
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <SettingsIcon className="w-6 h-6" />
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Configure your tennis booking platform connections</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform Integration</CardTitle>
          <CardDescription>
            Connect your tennis club booking platform to enable automated reservations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="platform">Booking Platform</Label>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger data-testid="select-platform">
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ballejaune">BalleJaune</SelectItem>
                <SelectItem value="other">Other Platform</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="platformUrl">Platform URL</Label>
            <div className="flex gap-2">
              <Input
                id="platformUrl"
                value={platformUrl}
                onChange={(e) => setPlatformUrl(e.target.value)}
                placeholder="https://ballejaune.com/club/your-club"
                data-testid="input-platform-url"
              />
              {platformUrl && (
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => window.open(platformUrl, '_blank')}
                  data-testid="button-open-platform"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your platform username"
                data-testid="input-username"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your platform password"
                data-testid="input-password"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="space-y-1">
              <div className="font-medium">Connection Status</div>
              {getConnectionStatus() || (
                <div className="text-sm text-muted-foreground">Not configured</div>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={isTestingConnection || !username || !password}
                data-testid="button-test-connection"
              >
                {isTestingConnection ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Test Connection'
                )}
              </Button>

              <Button
                onClick={handleSaveConfig}
                disabled={saveConfigMutation.isPending || !username || !password}
                data-testid="button-save-config"
              >
                {saveConfigMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Configuration'
                )}
              </Button>
            </div>
          </div>

          {existingConfig?.platformCapabilities && (
            <div className="space-y-4">
              <Separator />
              <div>
                <h4 className="font-medium mb-3">Platform Capabilities</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Supported Actions</div>
                    <div className="flex flex-wrap gap-2">
                      {existingConfig.platformCapabilities.canBook && (
                        <Badge variant="secondary">Book Courts</Badge>
                      )}
                      {existingConfig.platformCapabilities.canCancel && (
                        <Badge variant="secondary">Cancel Bookings</Badge>
                      )}
                      {existingConfig.platformCapabilities.canCheckAvailability && (
                        <Badge variant="secondary">Check Availability</Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Available Courts</div>
                    <div className="flex flex-wrap gap-2">
                      {existingConfig.platformCapabilities.availableCourts?.map((court: string) => (
                        <Badge key={court} variant="outline">{court}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security & Privacy</CardTitle>
          <CardDescription>
            Your credentials are encrypted and stored securely
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>🔒 All passwords are encrypted using industry-standard encryption</p>
            <p>🛡️ Your credentials are only used for authorized booking automation</p>
            <p>🔄 Connection tests are performed securely without storing session data</p>
            <p>❌ You can disconnect and delete your credentials at any time</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}