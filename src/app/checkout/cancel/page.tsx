"use client";

import Link from "next/link";
import { XCircle, ArrowLeft } from "lucide-react";

export default function CheckoutCancel() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Paiement annulé
          </h1>

          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Votre paiement a été annulé. Aucun montant n'a été débité de votre carte.
          </p>

          <div className="space-y-3">
            <Link
              href="/cart"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors block flex items-center justify-center gap-2"
            >
              <ArrowLeft size={20} />
              Retour au panier
            </Link>
            <Link
              href="/products"
              className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white py-3 px-4 rounded-lg font-semibold transition-colors block"
            >
              Continuer mes achats
            </Link>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-6">
            Si vous avez des questions, n'hésitez pas à nous contacter.
          </p>
        </div>
      </div>
    </div>
  );
}
