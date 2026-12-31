import { useTitle } from "../shop";

const CHANGES = [
  {
    title: "Finding a genre",
    text: "The 2022 menu compared lower-case input with a capitalised name, so “Action and Adventure” could never match. Each genre and author had its own copy of the same query, 65 in all. Seven of the 24 authors failed when typed exactly as the menu showed them. Now one query serves every filter, and the menus are read from the books themselves.",
    then: `if ch3.lower()=='Action And Adventure':
    cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
elif ch3.lower()=='alternate history':
    cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
elif ch3.lower()=='anthology':
    ...`,
    now: `if genre:
    query = query.where(func.lower(Book.genre) == genre.lower())`,
  },
  {
    title: "Adding a book with an apostrophe",
    text: "What you typed was pasted straight into the SQL. A title such as Harry's Book broke the statement, and a carefully chosen title could have run commands of its own. Now values travel separately from the query.",
    then: `add="INSERT INTO bookstore(...)
    VALUES('{}','{}',...)".format(ISBN,bname,...)
cur.execute(add)`,
    now: `book = Book(shop_id=shop.id, stock=qty, **values)
session.add(book)`,
  },
  {
    title: "Selling a book",
    text: "A sale used to delete the book. The shop forgot it had ever stocked it, and there was no count of copies or money. Now a sale lowers the stock and writes a line in the ledger. One statement checks and lowers the stock, so two people cannot buy the same last copy.",
    then: `cur.execute('delete from bookstore where ISBNno="{}"'.format(bsold))
con.commit()`,
    now: `update(Book)
    .where(Book.id == book.id, Book.stock >= qty)
    .values(stock=Book.stock - qty)`,
  },
  {
    title: "An empty shelf",
    text: "Choosing a genre with no books crashed the program, because it measured the longest result in an empty list. Now you get a plain message and a way back.",
    then: `s=len(sorted([str(l[i]) for l in result_set], key=len)[-1])
# IndexError: list index out of range`,
    now: `books.length === 0
  ? "Nothing on the shelf matches"
  : <Shelf books={books} />`,
  },
  {
    title: "Being the owner",
    text: "One password, written in the source code, opened the owner menu. The live site has no shared password to leak. Each visitor gets a separate copy of the shop, opened by a random key that only their browser holds.",
    then: `pw=input('PLEASE ENTER YOUR PASSWORD TO LOGIN AS OWNER : ')
if pw=='********':`,
    now: `token = secrets.token_urlsafe(32)
Shop(token_hash=sha256(token), expires_at=now + 24 hours)`,
  },
];

export default function ThenAndNow() {
  useTitle("Then and now");
  return (
    <article className="then">
      <h1>The same shop, a few years apart</h1>
      <p className="then__lead">
        The Treatise Attic began in 2022 as a class 12 computer science project: 402 lines of Python in a terminal, with a
        MySQL table behind it. This site keeps the name and the idea. Running the old code again showed what had to change.
      </p>
      {CHANGES.map((c) => (
        <section key={c.title}>
          <h2>{c.title}</h2>
          <p>{c.text}</p>
          <div className="pair">
            <figure>
              <figcaption>2022</figcaption>
              <pre tabIndex={0} aria-label={`${c.title}, 2022 code`}>
                <code>{c.then}</code>
              </pre>
            </figure>
            <figure>
              <figcaption>Now</figcaption>
              <pre tabIndex={0} aria-label={`${c.title}, code now`}>
                <code>{c.now}</code>
              </pre>
            </figure>
          </div>
        </section>
      ))}
      <p className="small">Code is shortened to fit.</p>
    </article>
  );
}
