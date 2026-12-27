-- Only untouched suggestions from the first migration. Preserve every user-created
-- item and any suggestion that someone has already selected or bought.
lock table party.items in share row exclusive mode;
delete from party.items i
where i.creator is null and i.buyer is null and i.quantity = ''
  and (i.name, i.category) in (
    ('Pizzas','Jantar'), ('Tábua de queijos','Petiscos'), ('Espumante','Bebidas'),
    ('Jogos de tabuleiro','Diversão'), ('Colunas de som','Material'),
    ('Bolo de chocolate','Sobremesas'), ('Gelo','Bebidas'), ('Batatas fritas','Petiscos'),
    ('Água','Bebidas'), ('Passas','Petiscos'), ('Copos','Material'), ('Cartas','Diversão')
  )
  and not exists (select from party.choices c where c.item=i.id);
