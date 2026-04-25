export interface SavingData {
  month: number;
  amount: number;
}

export interface LoanData {
  month: number;
  balance: number;
}

/**
 * Tinh lãi tiết kiệm (lãi kép hàng tháng)
 */
export function calculateSavingInterest(soTien: number, laiSuatNam: number, kyHanThang: number) {
  const monthlyRate = laiSuatNam / 12;
  const data: SavingData[] = [];
  let currentAmount = soTien;

  for (let month = 1; month <= kyHanThang; month++) {
    const interestThisMonth = currentAmount * monthlyRate;
    currentAmount += interestThisMonth;
    data.push({ month, amount: Math.round(currentAmount * 100) / 100 });
  }

  return {
    chartData: data,
    totalInterest: Math.round((currentAmount - soTien) * 100) / 100,
    totalAmount: Math.round(currentAmount * 100) / 100,
  };
}

/**
 * Tinh EMI (Dư nợ giảm dần)
 */
export function calculateEMI(loanAmount: number, annualRate: number, months: number) {
  const r = annualRate / 12;
  let monthlyPayment: number;

  if (r === 0) {
    monthlyPayment = loanAmount / months;
  } else {
    monthlyPayment = (loanAmount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  }

  const data: LoanData[] = [];
  data.push({ month: 0, balance: Math.round(loanAmount * 100) / 100 });

  let remainingBalance = loanAmount;
  for (let month = 1; month <= months; month++) {
    const interestPayment = remainingBalance * r;
    const principalPayment = monthlyPayment - interestPayment;
    remainingBalance -= principalPayment;
    data.push({ month, balance: Math.max(0, Math.round(remainingBalance * 100) / 100) });
  }

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    chartData: data,
  };
}
