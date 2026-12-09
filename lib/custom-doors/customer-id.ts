import { getSessionCustomerAccessToken } from '~/auth';
import { client } from '~/client';
import { graphql } from '~/client/graphql';

const CustomerIdQuery = graphql(`
  query CustomerIdQuery {
    customer {
      entityId
    }
  }
`);

// The signed-in customer's id, so a cart created through the management API belongs to them.
// Guests get undefined.
export async function getCustomerId(): Promise<number | undefined> {
  const customerAccessToken = await getSessionCustomerAccessToken();

  if (!customerAccessToken) return undefined;

  const { data } = await client.fetch({
    document: CustomerIdQuery,
    customerAccessToken,
    fetchOptions: { cache: 'no-store' },
  });

  return data.customer?.entityId ?? undefined;
}
