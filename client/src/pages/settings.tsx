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
import { CheckCircle, XCircle, Loader2, Settings as SettingsIcon, ExternalLink, ArrowLeft, Home } from 'lucide-react';
import { useLocation } from 'wouter';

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
  const [, setLocation] = useLocation();
  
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
    mutationFn: async (config: Omit<PlatformConfig, 'id' | 'userId'>) => {
      const response = await apiRequest('POST', '/api/platform-config', {
        userId,
        ...config,
      });
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configuration Saved!",
        description: "Your platform configuration has been saved successfully.",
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
        title: "Missing Credentials",
        description: "Please enter both username and password to test the connection.",
        variant: "destructive",
      });
      return;
    }

    testConnectionMutation.mutate({
      platform,
      platformUrl,
      username,
      encryptedPassword: password,
    });
  };

  const handleSaveConfig = () => {
    if (!username || !password) {
      toast({
        title: "Missing Credentials",
        description: "Please enter both username and password to save the configuration.",
        variant: "destructive",
      });
      return;
    }

    saveConfigMutation.mutate({
      platform,
      platformUrl,
      username,
      encryptedPassword: password,
    });
  };

  const handleBackToDashboard = () => {
    setLocation('/dashboard');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <nav className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={handleBackToDashboard}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center space-x-2">
                <SettingsIcon className="w-5 h-5 text-primary" />
                <span className="text-lg font-semibold">Settings</span>
              </div>
            </div>
            
            <Button
              variant="outline"
              onClick={handleBackToDashboard}
              className="flex items-center space-x-2"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {/* Platform Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <SettingsIcon className="w-5 h-5" />
                <span>Platform Configuration</span>
              </CardTitle>
              <CardDescription>
                Configure your tennis club platform credentials for automated booking.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="platform">Platform</Label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ballejaune">BalleJaune</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="platformUrl">Platform URL</Label>
                  <Input
                    id="platformUrl"
                    value={platformUrl}
                    onChange={(e) => setPlatformUrl(e.target.value)}
                    placeholder="https://ballejaune.com/club/bandol"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your tennis club username"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your tennis club password"
                  />
                </div>
              </div>

              <div className="flex space-x-4">
                <Button
                  onClick={handleTestConnection}
                  disabled={isTestingConnection || !username || !password}
                  variant="outline"
                >
                  {isTestingConnection ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Test Connection
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleSaveConfig}
                  disabled={saveConfigMutation.isPending || !username || !password}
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
            </CardContent>
          </Card>

          {/* Existing Configurations */}
          <Card>
            <CardHeader>
              <CardTitle>Current Configurations</CardTitle>
              <CardDescription>
                Your saved platform configurations and their status.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : platformConfigs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <SettingsIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No platform configurations found.</p>
                  <p className="text-sm">Configure your first platform above.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {platformConfigs.map((config) => (
                    <div
                      key={config.id}
                      className="flex items-center justify-between p-4 border border-border rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          {config.isConnected ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-500" />
                          )}
                          <span className="font-medium">{config.platform}</span>
                        </div>
                        <Badge variant={config.isConnected ? "default" : "secondary"}>
                          {config.isConnected ? "Connected" : "Disconnected"}
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        <p>Username: {config.username}</p>
                        {config.lastConnectionTest && (
                          <p>Last tested: {new Date(config.lastConnectionTest).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}