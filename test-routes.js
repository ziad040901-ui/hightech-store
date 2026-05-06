// Script de test pour vérifier les routes de commandes
async function testRoutes() {
  const baseUrl = 'http://localhost:3001';

  try {
    console.log('Création d\'une commande de démo...');
    const demoResponse = await fetch(`${baseUrl}/api/orders/demo`, {
      method: 'POST',
    });
    const demoOrder = await demoResponse.json();
    console.log('Commande de démo créée:', demoOrder);

    console.log('Récupération de toutes les commandes...');
    const listResponse = await fetch(`${baseUrl}/api/orders`);
    const orders = await listResponse.json();
    console.log('Commandes trouvées:', orders.length);

    if (orders.length > 0) {
      const orderId = orders[0].id;
      console.log(`Test du tracking pour la commande ${orderId}...`);
      const trackingResponse = await fetch(`${baseUrl}/api/orders/${orderId}/tracking`);
      const tracking = await trackingResponse.json();
      console.log('Tracking:', tracking);
    }
  } catch (error) {
    console.error('Erreur lors du test:', error);
  }
}

testRoutes();