import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ClientLayout } from './ClientLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { projectId } from '/utils/supabase/info';
import { ArrowLeft, ArrowRight, Package, Download } from 'lucide-react';
import jsPDF from 'jspdf';

export function ShipPackage() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    sender: {
      name: '',
      address: '',
      city: '',
      state: '',
      zip: '',
      phone: '',
    },
    recipient: {
      name: '',
      address: '',
      city: '',
      state: '',
      zip: '',
      phone: '',
    },
    package: {
      weight: '',
      length: '',
      width: '',
      height: '',
      description: '',
    },
    shippingSpeed: 'standard',
  });
  const [cost, setCost] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [isLoading, setIsLoading] = useState(false);
  const [createdShipment, setCreatedShipment] = useState<any>(null);

  const { user, token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-309c46c1`;

  const calculateCost = () => {
    const weight = parseFloat(formData.package.weight) || 0;
    const baseRate = 5.99;
    const weightRate = weight * 0.5;
    const speedMultiplier = 
      formData.shippingSpeed === 'express' ? 2.5 :
      formData.shippingSpeed === 'priority' ? 1.5 : 1;
    
    return (baseRate + weightRate) * speedMultiplier;
  };

  const handleNext = () => {
    if (step === 4) {
      const calculatedCost = calculateCost();
      setCost(calculatedCost);
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = async () => {
    setIsLoading(true);

    try {
      // For Stripe payments, in production you'd call Stripe API here
      // For now, we'll simulate payment success
      
      const response = await fetch(`${API_URL}/shipments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          sender: formData.sender,
          recipient: formData.recipient,
          packageInfo: formData.package,
          shippingSpeed: formData.shippingSpeed,
          cost,
          paymentMethod,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create shipment');
      }

      const data = await response.json();
      setCreatedShipment(data.shipment);
      await refreshUser(); // Refresh user to update balance
      toast.success('Shipment created successfully!');
      setStep(6); // Move to confirmation step
    } catch (error: any) {
      toast.error(error.message || 'Failed to create shipment');
    } finally {
      setIsLoading(false);
    }
  };

  const generateLabel = () => {
    if (!createdShipment) return;

    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(20);
    doc.text('ShipExpress Shipping Label', 20, 20);
    
    // Add tracking number
    doc.setFontSize(12);
    doc.text(`Tracking #: ${createdShipment.trackingNumber}`, 20, 35);
    
    // Add sender info
    doc.setFontSize(14);
    doc.text('From:', 20, 50);
    doc.setFontSize(10);
    doc.text(createdShipment.sender.name, 20, 58);
    doc.text(createdShipment.sender.address, 20, 64);
    doc.text(`${createdShipment.sender.city}, ${createdShipment.sender.state} ${createdShipment.sender.zip}`, 20, 70);
    
    // Add recipient info
    doc.setFontSize(14);
    doc.text('To:', 20, 90);
    doc.setFontSize(10);
    doc.text(createdShipment.recipient.name, 20, 98);
    doc.text(createdShipment.recipient.address, 20, 104);
    doc.text(`${createdShipment.recipient.city}, ${createdShipment.recipient.state} ${createdShipment.recipient.zip}`, 20, 110);
    
    // Add package info
    doc.setFontSize(14);
    doc.text('Package Details:', 20, 130);
    doc.setFontSize(10);
    doc.text(`Weight: ${createdShipment.packageInfo.weight} lbs`, 20, 138);
    doc.text(`Dimensions: ${createdShipment.packageInfo.length}x${createdShipment.packageInfo.width}x${createdShipment.packageInfo.height} in`, 20, 144);
    
    // Save PDF
    doc.save(`shipping-label-${createdShipment.trackingNumber}.pdf`);
    toast.success('Shipping label downloaded!');
  };

  return (
    <ClientLayout>
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-[#333366]">Ship a Package</CardTitle>
            <CardDescription>Complete the form to create your shipment</CardDescription>
            
            {/* Progress Indicator */}
            <div className="flex justify-between mt-4">
              {['Sender', 'Recipient', 'Package', 'Speed', 'Payment', 'Confirm'].map((label, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      step > idx + 1
                        ? 'bg-green-500 text-white'
                        : step === idx + 1
                        ? 'bg-[#CC0000] text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="text-xs mt-1 text-gray-600 hidden sm:block">{label}</div>
                </div>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {/* Step 1: Sender Info */}
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#333366]">Sender Information</h3>
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="senderName">Full Name *</Label>
                    <Input
                      id="senderName"
                      value={formData.sender.name}
                      onChange={(e) => setFormData({
                        ...formData,
                        sender: { ...formData.sender, name: e.target.value }
                      })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="senderAddress">Street Address *</Label>
                    <Input
                      id="senderAddress"
                      value={formData.sender.address}
                      onChange={(e) => setFormData({
                        ...formData,
                        sender: { ...formData.sender, address: e.target.value }
                      })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="senderCity">City *</Label>
                      <Input
                        id="senderCity"
                        value={formData.sender.city}
                        onChange={(e) => setFormData({
                          ...formData,
                          sender: { ...formData.sender, city: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="senderState">State *</Label>
                      <Input
                        id="senderState"
                        value={formData.sender.state}
                        onChange={(e) => setFormData({
                          ...formData,
                          sender: { ...formData.sender, state: e.target.value }
                        })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="senderZip">ZIP Code *</Label>
                      <Input
                        id="senderZip"
                        value={formData.sender.zip}
                        onChange={(e) => setFormData({
                          ...formData,
                          sender: { ...formData.sender, zip: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="senderPhone">Phone *</Label>
                      <Input
                        id="senderPhone"
                        value={formData.sender.phone}
                        onChange={(e) => setFormData({
                          ...formData,
                          sender: { ...formData.sender, phone: e.target.value }
                        })}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Recipient Info */}
            {step === 2 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#333366]">Recipient Information</h3>
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="recipientName">Full Name *</Label>
                    <Input
                      id="recipientName"
                      value={formData.recipient.name}
                      onChange={(e) => setFormData({
                        ...formData,
                        recipient: { ...formData.recipient, name: e.target.value }
                      })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="recipientAddress">Street Address *</Label>
                    <Input
                      id="recipientAddress"
                      value={formData.recipient.address}
                      onChange={(e) => setFormData({
                        ...formData,
                        recipient: { ...formData.recipient, address: e.target.value }
                      })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recipientCity">City *</Label>
                      <Input
                        id="recipientCity"
                        value={formData.recipient.city}
                        onChange={(e) => setFormData({
                          ...formData,
                          recipient: { ...formData.recipient, city: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="recipientState">State *</Label>
                      <Input
                        id="recipientState"
                        value={formData.recipient.state}
                        onChange={(e) => setFormData({
                          ...formData,
                          recipient: { ...formData.recipient, state: e.target.value }
                        })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recipientZip">ZIP Code *</Label>
                      <Input
                        id="recipientZip"
                        value={formData.recipient.zip}
                        onChange={(e) => setFormData({
                          ...formData,
                          recipient: { ...formData.recipient, zip: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="recipientPhone">Phone *</Label>
                      <Input
                        id="recipientPhone"
                        value={formData.recipient.phone}
                        onChange={(e) => setFormData({
                          ...formData,
                          recipient: { ...formData.recipient, phone: e.target.value }
                        })}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Package Details */}
            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#333366]">Package Details</h3>
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="weight">Weight (lbs) *</Label>
                    <Input
                      id="weight"
                      type="number"
                      step="0.1"
                      value={formData.package.weight}
                      onChange={(e) => setFormData({
                        ...formData,
                        package: { ...formData.package, weight: e.target.value }
                      })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="length">Length (in) *</Label>
                      <Input
                        id="length"
                        type="number"
                        value={formData.package.length}
                        onChange={(e) => setFormData({
                          ...formData,
                          package: { ...formData.package, length: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="width">Width (in) *</Label>
                      <Input
                        id="width"
                        type="number"
                        value={formData.package.width}
                        onChange={(e) => setFormData({
                          ...formData,
                          package: { ...formData.package, width: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="height">Height (in) *</Label>
                      <Input
                        id="height"
                        type="number"
                        value={formData.package.height}
                        onChange={(e) => setFormData({
                          ...formData,
                          package: { ...formData.package, height: e.target.value }
                        })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Package Description *</Label>
                    <Input
                      id="description"
                      value={formData.package.description}
                      onChange={(e) => setFormData({
                        ...formData,
                        package: { ...formData.package, description: e.target.value }
                      })}
                      placeholder="e.g., Books, Electronics, Clothing"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Shipping Speed */}
            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#333366]">Shipping Speed</h3>
                <RadioGroup value={formData.shippingSpeed} onValueChange={(value) => 
                  setFormData({ ...formData, shippingSpeed: value })
                }>
                  <div className="flex items-center space-x-2 border p-4 rounded-md cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="standard" id="standard" />
                    <Label htmlFor="standard" className="flex-1 cursor-pointer">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">Standard Shipping</div>
                          <div className="text-sm text-gray-500">5-7 business days</div>
                        </div>
                        <div className="text-lg font-semibold text-[#333366]">
                          ${(calculateCost() * 1).toFixed(2)}
                        </div>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 border p-4 rounded-md cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="priority" id="priority" />
                    <Label htmlFor="priority" className="flex-1 cursor-pointer">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">Priority Shipping</div>
                          <div className="text-sm text-gray-500">2-3 business days</div>
                        </div>
                        <div className="text-lg font-semibold text-[#333366]">
                          ${(calculateCost() * 1.5).toFixed(2)}
                        </div>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 border p-4 rounded-md cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="express" id="express" />
                    <Label htmlFor="express" className="flex-1 cursor-pointer">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">Express Shipping</div>
                          <div className="text-sm text-gray-500">1-2 business days</div>
                        </div>
                        <div className="text-lg font-semibold text-[#333366]">
                          ${(calculateCost() * 2.5).toFixed(2)}
                        </div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            {/* Step 5: Payment */}
            {step === 5 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#333366]">Payment Method</h3>
                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Cost:</span>
                    <span className="text-2xl font-bold text-[#333366]">${cost.toFixed(2)}</span>
                  </div>
                </div>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  <div className="flex items-center space-x-2 border p-4 rounded-md cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="stripe" id="stripe" />
                    <Label htmlFor="stripe" className="flex-1 cursor-pointer">
                      <div className="font-medium">Credit/Debit Card (Stripe)</div>
                      <div className="text-sm text-gray-500">Pay securely with Stripe</div>
                    </Label>
                  </div>
                  {user?.accountType === 'business' && (
                    <div className="flex items-center space-x-2 border p-4 rounded-md cursor-pointer hover:bg-gray-50">
                      <RadioGroupItem value="balance" id="balance" />
                      <Label htmlFor="balance" className="flex-1 cursor-pointer">
                        <div className="font-medium">Account Balance</div>
                        <div className="text-sm text-gray-500">
                          Available: ${user.balance?.toFixed(2)}
                          {user.balance && user.balance < cost && (
                            <span className="text-red-500 ml-2">(Insufficient balance)</span>
                          )}
                        </div>
                      </Label>
                    </div>
                  )}
                </RadioGroup>
              </div>
            )}

            {/* Step 6: Confirmation */}
            {step === 6 && createdShipment && (
              <div className="space-y-4 text-center">
                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                  <Package className="h-16 w-16 text-green-600 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-green-700 mb-2">Shipment Created!</h3>
                  <p className="text-gray-600 mb-4">Your package is ready to ship</p>
                  <div className="bg-white p-4 rounded border inline-block">
                    <div className="text-sm text-gray-600 mb-1">Tracking Number</div>
                    <div className="text-2xl font-mono font-bold text-[#333366]">
                      {createdShipment.trackingNumber}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Button onClick={generateLabel} className="w-full bg-[#CC0000] hover:bg-red-700">
                    <Download className="mr-2 h-4 w-4" />
                    Download Shipping Label (PDF)
                  </Button>
                  <Button onClick={() => navigate('/client/track?number=' + createdShipment.trackingNumber)} variant="outline" className="w-full">
                    Track This Shipment
                  </Button>
                  <Button onClick={() => navigate('/client/dashboard')} variant="ghost" className="w-full">
                    Back to Dashboard
                  </Button>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            {step < 6 && (
              <div className="flex justify-between mt-6 pt-6 border-t">
                {step > 1 && (
                  <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                )}
                {step < 5 ? (
                  <Button onClick={handleNext} className="ml-auto bg-[#CC0000] hover:bg-red-700">
                    Next
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit} 
                    className="ml-auto bg-[#CC0000] hover:bg-red-700"
                    disabled={isLoading || (paymentMethod === 'balance' && user && user.balance! < cost)}
                  >
                    {isLoading ? 'Processing...' : 'Confirm & Pay'}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ClientLayout>
  );
}
