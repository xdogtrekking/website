import type { IdDocumentType, LatLng } from "@/lib/newCustomerForm";

/**
 * Walk-in signup. Phone OTP and the Firestore write go through trusted
 * Firebase paths. The browser is not allowed to write the customers collection.
 * Those calls are not connected in this static site yet.
 */

export class CustomerServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CustomerServiceError";
  }
}

export type WalkInCustomer = {
  phone: string;
  billingName: string;
  address: string;
  location: LatLng;
  idDocument: { type: IdDocumentType; file: File };
  alternatePhone?: string;
  email?: string;
};

export async function sendPhoneOtp(phone: string): Promise<void> {
  void phone;
  throw new CustomerServiceError("Phone verification is not connected yet.");
}

export async function verifyPhoneOtp(phone: string, code: string): Promise<void> {
  void phone;
  void code;
  throw new CustomerServiceError("Phone verification is not connected yet.");
}

export async function createWalkInCustomer(customer: WalkInCustomer): Promise<void> {
  void customer;
  throw new CustomerServiceError("The customer record could not be saved. The shop database is not connected yet.");
}
