# New Restaurant Registry

Create a new restaurant registration in the SnackSapp system.

## Arguments

$ARGUMENTS - Restaurant name and optional details (e.g., "Pizza Roma" or "Pizza Roma, Italian, Paris")

## Instructions

When this command is invoked, help the user create a new restaurant entry by:

1. **Parse the arguments** to extract:
   - Restaurant name (required)
   - Cuisine type (optional)
   - Location/city (optional)

2. **Generate the necessary files/records**:
   - Create a seed script or SQL migration for the restaurant in `backend/prisma/seed/`
   - Include default categories appropriate for the cuisine type
   - Set up default restaurant settings (hours, delivery radius, etc.)

3. **Default categories by cuisine type**:
   - **Pizza/Italian**: Pizzas, Pates, Desserts, Boissons
   - **Snack/Fast-food**: Burgers, Sandwichs, Frites, Boissons, Desserts
   - **General**: Entrees, Plats, Desserts, Boissons

4. **Default settings to include**:
   ```javascript
   {
     openingHours: "11:00-22:00",
     deliveryEnabled: true,
     deliveryRadius: 5, // km
     minimumOrder: 10, // EUR
     deliveryFee: 2.50,
     estimatedDeliveryTime: 30, // minutes
     acceptedPayments: ["cash", "card"],
     isActive: true
   }
   ```

5. **Output**:
   - Create the seed file at `backend/prisma/seed/restaurants/<restaurant-slug>.js`
   - Provide instructions on how to run the seed
   - Show what was created

## Example Usage

```
/new-registry Pizza Roma
/new-registry "Chez Ali, Snack, Lyon"
/new-registry "Le Gourmet"
```
